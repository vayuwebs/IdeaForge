alter table profiles
  add column if not exists role text default 'user',
  add column if not exists avatar_url text;

create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  owner_id uuid references profiles(id),
  created_at timestamptz default now()
);

create table if not exists workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'manager', 'member', 'viewer')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz default now(),
  joined_at timestamptz default now(),
  unique (workspace_id, user_id)
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  slug text,
  description text,
  manager_id uuid references profiles(id),
  created_at timestamptz default now(),
  unique (workspace_id, name)
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('manager', 'member', 'viewer')),
  created_at timestamptz default now(),
  joined_at timestamptz default now(),
  unique (team_id, user_id)
);

create table if not exists workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  team_id uuid references teams(id) on delete set null,
  email text not null,
  role text not null default 'member' check (role in ('owner', 'admin', 'manager', 'member', 'viewer')),
  invited_by uuid references profiles(id),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  created_at timestamptz default now()
);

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

alter table tasks add column if not exists workspace_id uuid references workspaces(id);
alter table tasks add column if not exists team_id uuid references teams(id);
alter table notes add column if not exists workspace_id uuid references workspaces(id);
alter table notes add column if not exists team_id uuid references teams(id);
alter table expenses add column if not exists workspace_id uuid references workspaces(id);
alter table expenses add column if not exists team_id uuid references teams(id);
alter table staff add column if not exists workspace_id uuid references workspaces(id);
alter table staff add column if not exists team_id uuid references teams(id);
alter table ideas add column if not exists workspace_id uuid references workspaces(id);
alter table ideas add column if not exists team_id uuid references teams(id);
alter table email_accounts add column if not exists workspace_id uuid references workspaces(id);
alter table ai_actions add column if not exists workspace_id uuid references workspaces(id);
alter table voice_samples add column if not exists workspace_id uuid references workspaces(id);

alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table workspace_invites enable row level security;
alter table team_messages enable row level security;

create policy "Users can view their workspaces"
on workspaces for select
using (
  owner_id = auth.uid()
  or exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspaces.id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can view their workspace memberships"
on workspace_members for select
using (user_id = auth.uid());

create policy "Users can view their teams"
on teams for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = teams.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can view their team memberships"
on team_members for select
using (user_id = auth.uid());

create policy "Users can view their invites"
on workspace_invites for select
using (email = auth.email());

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
