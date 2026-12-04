-- Add workspace-level policies for tasks
create policy "Users can view workspace tasks"
on tasks for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = tasks.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can insert workspace tasks"
on tasks for insert
with check (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can update workspace tasks"
on tasks for update
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = tasks.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can delete workspace tasks"
on tasks for delete
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = tasks.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

-- Add workspace-level policies for notes
create policy "Users can view workspace notes"
on notes for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = notes.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can insert workspace notes"
on notes for insert
with check (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can update workspace notes"
on notes for update
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = notes.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can delete workspace notes"
on notes for delete
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = notes.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

-- Add workspace-level policies for expenses
create policy "Users can view workspace expenses"
on expenses for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = expenses.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can insert workspace expenses"
on expenses for insert
with check (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can update workspace expenses"
on expenses for update
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = expenses.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can delete workspace expenses"
on expenses for delete
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = expenses.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

-- Add workspace-level policies for ideas
create policy "Users can view workspace ideas"
on ideas for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = ideas.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can insert workspace ideas"
on ideas for insert
with check (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can update workspace ideas"
on ideas for update
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = ideas.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can delete workspace ideas"
on ideas for delete
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = ideas.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

-- Add workspace-level policies for staff
create policy "Users can view workspace staff"
on staff for select
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = staff.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can insert workspace staff"
on staff for insert
with check (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can update workspace staff"
on staff for update
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = staff.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);

create policy "Users can delete workspace staff"
on staff for delete
using (
  exists (
    select 1
    from workspace_members wm
    where wm.workspace_id = staff.workspace_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  )
);
