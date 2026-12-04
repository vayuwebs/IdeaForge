create table if not exists workspace_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references workspaces(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  plan_id text not null check (plan_id in ('starter', 'growth', 'scale')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  status text not null default 'pending' check (status in ('pending', 'active', 'cancelled', 'past_due')),
  amount_paise integer not null,
  currency text not null default 'INR',
  provider text not null default 'manual',
  provider_order_id text,
  provider_payment_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  plan_id text not null check (plan_id in ('starter', 'growth', 'scale')),
  billing_cycle text not null check (billing_cycle in ('monthly', 'yearly')),
  amount_paise integer not null,
  currency text not null default 'INR',
  provider text not null default 'manual',
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'cancelled')),
  provider_order_id text unique not null,
  provider_payment_id text,
  provider_signature text,
  provider_payload jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_workspace_subscriptions_workspace_id
  on workspace_subscriptions(workspace_id);

create index if not exists idx_payment_transactions_workspace_id
  on payment_transactions(workspace_id);

create index if not exists idx_payment_transactions_user_id
  on payment_transactions(user_id);

alter table workspace_subscriptions enable row level security;
alter table payment_transactions enable row level security;

create policy "Users can view subscriptions for their workspaces"
on workspace_subscriptions for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_subscriptions.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can view payment transactions for their workspaces"
on payment_transactions for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = payment_transactions.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);
