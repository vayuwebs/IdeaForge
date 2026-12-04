import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getUserWorkspaces } from '@/lib/workspaces';

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const admin = createAdminClient();
  await syncUserWorkspaceAccess(admin as any, user);
  const access = await getAccessContext(supabase, user);
  const workspaceState = await getUserWorkspaces(supabase, user.id);

  return NextResponse.json({
    authenticated: true,
    access,
    workspaceState,
  });
}
