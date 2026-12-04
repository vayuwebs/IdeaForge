begin;

-- These grants are removed only after the replacement deployment is ready.

do $$
declare
  table_name text;
begin
  foreach table_name in array array['profiles','workspaces','workspace_members','workspace_invites','teams','team_members','team_messages',
    'tasks','notes','ideas','expenses','staff','ai_actions','email_accounts','voice_samples','workspace_subscriptions','payment_transactions','notification_push_tokens'] loop
    if to_regclass('public.'||table_name) is not null then
      execute format('revoke all on public.%I from public,anon,authenticated',table_name);
    end if;
  end loop;

  -- The legacy Auth trigger uses explicitly qualified relations.
  if to_regprocedure('public.handle_new_user()') is not null then
    alter function public.handle_new_user() set search_path = '';
    revoke execute on function public.handle_new_user() from public, anon, authenticated;
  end if;
end $$;

commit;
