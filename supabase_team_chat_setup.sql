create table if not exists team_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz default now()
);

create index if not exists team_messages_team_created_at_idx
  on team_messages (team_id, created_at desc);

alter table team_messages enable row level security;

create policy "Users can view team messages"
on team_messages for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = team_messages.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
  and (
    exists (
      select 1
      from team_members tm
      where tm.team_id = team_messages.team_id
        and tm.user_id = auth.uid()
    )
    or exists (
      select 1
      from workspace_members wm
      where wm.workspace_id = team_messages.workspace_id
        and wm.user_id = auth.uid()
        and wm.status = 'active'
        and wm.role in ('owner', 'admin')
    )
  )
);

create policy "Users can send team messages"
on team_messages for insert
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = team_messages.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
  and (
    exists (
      select 1
      from team_members tm
      where tm.team_id = team_messages.team_id
        and tm.user_id = auth.uid()
        and tm.role in ('manager', 'member')
    )
    or exists (
      select 1
      from workspace_members wm
      where wm.workspace_id = team_messages.workspace_id
        and wm.user_id = auth.uid()
        and wm.status = 'active'
        and wm.role in ('owner', 'admin')
    )
  )
);
