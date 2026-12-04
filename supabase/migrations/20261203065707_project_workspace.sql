begin;

-- Only the server can call these functions. The roster and projects are a
-- versioned aggregate; work items are separate so edits only rewrite changed items.
create table public.hub_spaces (
  id uuid primary key,
  owner uuid not null references auth.users(id),
  version bigint not null,
  directory jsonb not null
);
create index hub_spaces_directory on public.hub_spaces using gin(directory jsonb_path_ops);
create index hub_spaces_owner on public.hub_spaces(owner);
create table public.hub_items (
  workspace uuid not null references public.hub_spaces on delete cascade,
  id uuid not null,
  record jsonb not null,
  primary key(workspace,id)
);
create table public.hub_preferences (
  id uuid primary key references auth.users on delete cascade,
  settings jsonb not null
);
alter table public.hub_spaces enable row level security;
alter table public.hub_items enable row level security;
alter table public.hub_preferences enable row level security;
revoke all on public.hub_spaces, public.hub_items, public.hub_preferences from public, anon, authenticated;
grant select,insert,update,delete on public.hub_spaces,public.hub_items,public.hub_preferences to service_role;

create function public.hub_directory(actor uuid, address text)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'workspaces',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.directory->>'name') order by s.directory->>'name')
      from public.hub_spaces s where directory @> jsonb_build_object('members',jsonb_build_array(jsonb_build_object('id',actor)))),'[]'),
    'invitations',coalesce((select jsonb_agg(jsonb_build_object('workspace',s.id,'version',s.version,'name',s.directory->>'name',
      'id',i->>'id','role',i->>'role','expires',i->>'expires'))
      from public.hub_spaces s, jsonb_array_elements(directory->'invites') i
      where directory @> jsonb_build_object('invites',jsonb_build_array(jsonb_build_object('email',address)))
        and i->>'email'=address and (i->>'expires')::timestamptz > now()),'[]'))
$$;

create function public.hub_snapshot(target uuid,actor uuid,address text)
returns jsonb language sql stable set search_path='' as $$
  select directory || jsonb_build_object('version',s.version,'items',
    coalesce((select jsonb_agg(record order by record->>'updated' desc) from public.hub_items where workspace=target),'[]'))
  from public.hub_spaces s where s.id=target and (
    directory @> jsonb_build_object('members',jsonb_build_array(jsonb_build_object('id',actor))) or
    (address <> '' and directory @> jsonb_build_object('invites',jsonb_build_array(jsonb_build_object('email',address)))))
$$;

create function public.hub_commit(target uuid,expected bigint,metadata jsonb,changed jsonb,removed uuid[])
returns boolean language plpgsql set search_path='' as $$
declare
  primary_owner uuid;
begin
  select (person->>'id')::uuid into strict primary_owner
    from jsonb_array_elements(metadata->'members') person where person->>'role'='owner';
  if expected=0 then
    insert into public.hub_spaces values(target,primary_owner,1,metadata);
  else
    update public.hub_spaces set version=version+1,owner=primary_owner,directory=metadata
      where id=target and version=expected;
    if not found then return false; end if;
  end if;
  delete from public.hub_items where workspace=target and id=any(removed);
  insert into public.hub_items(workspace,id,record)
    select target,(item->>'id')::uuid,item from jsonb_array_elements(changed) item
    on conflict(workspace,id) do update set record=excluded.record;
  return true;
end $$;
revoke all on function public.hub_directory(uuid,text),public.hub_snapshot(uuid,uuid,text),public.hub_commit(uuid,bigint,jsonb,jsonb,uuid[]) from public,anon,authenticated;
grant execute on function public.hub_directory(uuid,text),public.hub_snapshot(uuid,uuid,text),public.hub_commit(uuid,bigint,jsonb,jsonb,uuid[]) to service_role;

-- Preserve the original records. Copy active rosters where the owner is
-- unambiguous. Old teams had conflicting permission models, so imported
-- work starts private to the owner until they review project access.
do $$
declare
  ws record;
  person record;
  roster jsonb;
  meta jsonb;
  table_name text;
  rec jsonb;
  item jsonb;
  dest uuid;
  pid uuid;
  uid uuid;
  item_id uuid;
begin
  if to_regclass('public.workspaces') is not null and to_regclass('public.workspace_members') is not null then
    for ws in select w.* from public.workspaces w join public.workspace_members m
      on m.workspace_id=w.id and m.user_id=w.owner_id and m.status='active' and m.role='owner'
    loop
      select jsonb_agg(jsonb_build_object('id',u.id,'email',lower(u.email),
        'name',coalesce(nullif(p.full_name,''),split_part(u.email,'@',1),'Member'),
        'role',case when u.id=ws.owner_id then 'owner' when m.role='viewer' then 'viewer' else 'member' end))
      into roster from public.workspace_members m join auth.users u on m.user_id=u.id
        left join public.profiles p on p.id=u.id where m.workspace_id=ws.id and m.status='active';
      meta=jsonb_build_object('id',ws.id,'name',ws.name,'members',roster,'invites','[]'::jsonb,'projects','[]'::jsonb);
      perform public.hub_commit(ws.id,0,meta,'[]','{}');
    end loop;
  end if;

  create temporary table hub_personal_map(user_id uuid primary key,space uuid) on commit drop;
  foreach table_name in array array['tasks','notes','expenses','ideas'] loop
    if to_regclass('public.'||table_name) is null then continue; end if;
    for rec in execute format('select to_jsonb(t) from public.%I t',table_name) loop
      dest=(rec->>'workspace_id')::uuid;
      uid=(rec->>'user_id')::uuid;
      if dest is null then
        select space into dest from hub_personal_map where user_id=uid;
        if dest is null then
          select * into person from auth.users where id=uid;
          if not found then continue; end if;
          dest=gen_random_uuid();
          roster=jsonb_build_array(jsonb_build_object('id',uid,'email',lower(person.email),
            'name',coalesce(split_part(person.email,'@',1),'Member'),'role','owner'));
          perform public.hub_commit(dest,0,jsonb_build_object('id',dest,'name','Personal archive','members',roster,
            'invites','[]'::jsonb,'projects','[]'::jsonb),'[]','{}');
          insert into hub_personal_map values(uid,dest);
        end if;
      end if;
      select directory into meta from public.hub_spaces where id=dest;
      if not found then continue; end if;
      pid=(meta->'projects'->0->>'id')::uuid;
      if pid is null then
        pid=gen_random_uuid();
        update public.hub_spaces set directory=jsonb_set(directory,'{projects}',jsonb_build_array(jsonb_build_object(
          'id',pid,'name','Imported work','description','Review access and assignments before sharing.',
          'color','#7256da','people','[]'::jsonb,'sharedLedger',false,'archived',false))) where id=dest;
      end if;
      item_id=(rec->>'id')::uuid;
      item=jsonb_build_object('id',item_id,'project',pid,'author',uid,'comments','[]'::jsonb,
        'updated',coalesce(rec->>'created_at',now()::text),'title',coalesce(nullif(rec->>'title',''),nullif(rec->>'description',''),'Untitled'),
        'description',coalesce(rec->>'content',rec->>'description',rec->>'result_json',''));
      if table_name='tasks' then
        item=item||jsonb_build_object('kind','task','assigned',null,'checklist','[]'::jsonb,
          'priority',case when lower(rec->>'priority') in ('urgent','high','low') then initcap(rec->>'priority') else 'Medium' end,
          'due',left(rec->>'due_date',10),'stage',case lower(rec->>'status') when 'done' then 'Done' when 'completed' then 'Done'
          when 'in_progress' then 'In progress' when 'review' then 'In review' else 'To do' end);
      elsif table_name='expenses' then
        item=item||jsonb_build_object('kind','expense','amount',abs(round(coalesce((rec->>'amount')::numeric,0)*100)),
          'currency',coalesce(nullif(upper(rec->>'currency'),''),'INR'),'date',coalesce(rec->>'expense_date',current_date::text),
          'category',coalesce(rec->>'category','Other'),'income',(rec->>'amount')::numeric>0);
      else
        item=item||jsonb_build_object('kind','topic');
      end if;
      insert into public.hub_items values(dest,item_id,item);
    end loop;
  end loop;

  foreach table_name in array array['profiles','workspaces','workspace_members','workspace_invites','teams','team_members','team_messages',
    'tasks','notes','ideas','expenses','staff','ai_actions','email_accounts','voice_samples','workspace_subscriptions','payment_transactions','notification_push_tokens'] loop
    if to_regclass('public.'||table_name) is not null then
      execute format('revoke all on public.%I from public,anon,authenticated',table_name);
    end if;
  end loop;
end $$;
commit;
