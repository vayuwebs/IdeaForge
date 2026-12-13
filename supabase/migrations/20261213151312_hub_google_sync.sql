-- Keep older deployments from returning restricted tasks through their admin view.
alter function public.hub_snapshot(uuid,uuid,text) rename to hub_snapshot_v2;
create function public.hub_snapshot(target uuid,actor uuid,address text)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_set(s,'{items}',coalesce((select jsonb_agg(i) from jsonb_array_elements(s->'items') i
    where coalesce(i->>'visibility','project')='project'),'[]'))
    from public.hub_snapshot_v2(target,actor,address) s
$$;

create table public.hub_google (
  actor uuid primary key references auth.users on delete cascade,
  workspace uuid not null references public.hub_spaces on delete cascade,
  project uuid not null,
  subject text unique not null,
  email text not null,
  credential text,
  links jsonb not null default '[]',
  synced timestamptz,
  problem text,
  lease uuid,
  until_at timestamptz not null default '-infinity',
  next_run timestamptz not null default now()
);
create index hub_google_workspace on public.hub_google(workspace);
create table public.hub_sync_ticket (
  ticket uuid primary key default gen_random_uuid(),
  expires timestamptz not null default now()+interval '90 seconds'
);
alter table public.hub_google enable row level security;
alter table public.hub_sync_ticket enable row level security;
revoke all on public.hub_google, public.hub_sync_ticket from public,anon,authenticated;
grant select,insert,update,delete on public.hub_google,public.hub_sync_ticket to service_role;

-- A worker owns one short lease. Never commit an import separately from its
-- remote ID, or a retry after a workspace conflict could duplicate the task.
create function public.hub_sync_finish(member_id uuid, lock_id uuid, expected bigint,
  changes jsonb, mapping jsonb)
returns boolean language plpgsql set search_path='' as $$
declare target uuid;
begin
  select workspace into target from public.hub_google
    where actor=member_id and lease=lock_id and until_at>now() and credential is not null for update;
  if not found then return false; end if;
  perform 1 from public.hub_spaces where id=target and version=expected for update;
  if not found then return false; end if;
  if jsonb_array_length(changes)>0 then
    update public.hub_spaces set version=version+1 where id=target;
    insert into public.hub_items(workspace,id,record)
      select target,(item->>'id')::uuid,item from jsonb_array_elements(changes) item
      on conflict(workspace,id) do update set record=excluded.record;
  end if;
  update public.hub_google set links=mapping,synced=now(),problem=null,
    lease=null,until_at='-infinity',next_run=now()+interval '4 minutes' where actor=member_id;
  return true;
end $$;
revoke all on function public.hub_snapshot(uuid,uuid,text),public.hub_sync_finish(uuid,uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.hub_snapshot(uuid,uuid,text),public.hub_sync_finish(uuid,uuid,bigint,jsonb,jsonb) to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
-- One-use bearer ticket per invocation. No keys in the schedule or in URLs.
select cron.schedule('ideaforge-google-sync','*/5 * * * *',$job$
  delete from public.hub_sync_ticket where expires<=now();
  with tickets as (
    insert into public.hub_sync_ticket(ticket)
    select gen_random_uuid() where exists (
      select 1 from public.hub_google where credential is not null and next_run<=now() and until_at<now()
    ) returning ticket
  )
  select net.http_post(url:='https://idea-forge-navy.vercel.app/api/google/worker',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket::text),
    body:='{}'::jsonb,timeout_milliseconds:=58000) from tickets;
$job$);
