import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { ACTIVE_WORKSPACE_COOKIE, createWorkspaceForUser } from '@/lib/workspaces';

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';

  if (!name) {
    return NextResponse.json({ success: false, error: 'Workspace name is required' }, { status: 400 });
  }

  try {
    const workspace = await createWorkspaceForUser(supabase, user, name);

    cookies().set(ACTIVE_WORKSPACE_COOKIE, workspace.id, {
      path: '/',
      sameSite: 'lax',
      httpOnly: true,
    });

    return NextResponse.json({ success: true, workspace });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create workspace';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
