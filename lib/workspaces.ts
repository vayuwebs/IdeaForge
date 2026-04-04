import { cookies } from 'next/headers';
import type { User } from '@supabase/supabase-js';
import { deriveUserFullName } from '@/lib/profiles';

export const ACTIVE_WORKSPACE_COOKIE = 'ideaforge_active_workspace';

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'workspace';
}

export async function createWorkspaceForUser(supabase: any, user: User, workspaceName: string) {
  const normalizedName = workspaceName.trim();
  if (!normalizedName) {
    throw new Error('Workspace name is required');
  }

  const workspaceSlug = `${slugify(normalizedName)}-${Date.now().toString(36).slice(-6)}`;

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({
      name: normalizedName,
      slug: workspaceSlug,
      owner_id: user.id,
    })
    .select('id, name, slug')
    .single();

  if (workspaceError || !workspace) {
    throw new Error(`Failed to create workspace: ${workspaceError?.message || 'Unknown error'}`);
  }

  const { error: memberError } = await supabase.from('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: user.id,
    role: 'owner',
    status: 'active',
  });

  if (memberError) {
    throw new Error(`Failed to create workspace membership: ${memberError.message}`);
  }

  return workspace;
}

export async function ensureWorkspaceForUser(supabase: any, user: User) {
  const { data: existingMembership } = await supabase
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (existingMembership?.workspace_id) {
    return existingMembership.workspace_id;
  }

  const ownerName = deriveUserFullName(user);
  const workspaceName =
    user.user_metadata?.business_name ||
    user.user_metadata?.company ||
    `${ownerName.split(' ')[0] || 'IdeaForge'} Workspace`;

  const workspace = await createWorkspaceForUser(supabase, user, workspaceName);
  return workspace.id;
}

export async function getActiveWorkspaceId(supabase: any, userId: string) {
  const cookieStore = cookies();
  const requestedWorkspaceId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value || null;

  if (requestedWorkspaceId) {
    const { data: requestedMembership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .eq('workspace_id', requestedWorkspaceId)
      .limit(1)
      .maybeSingle();

    if (requestedMembership?.workspace_id) {
      return requestedMembership.workspace_id;
    }
  }

  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  return data?.workspace_id || null;
}

export async function getUserWorkspaces(supabase: any, userId: string) {
  const activeWorkspaceId = await getActiveWorkspaceId(supabase, userId);
  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', userId)
    .eq('status', 'active');

  const workspaceIds = (memberships || []).map((membership: any) => membership.workspace_id).filter(Boolean);
  if (workspaceIds.length === 0) {
    return { activeWorkspaceId, workspaces: [] as Array<{ id: string; name: string; slug: string | null; role: string }> };
  }

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id, name, slug')
    .in('id', workspaceIds);

  const roleByWorkspaceId = new Map((memberships || []).map((membership: any) => [membership.workspace_id, membership.role]));

  const items = (workspaces || [])
    .map((workspace: any) => ({
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role: roleByWorkspaceId.get(workspace.id) || 'member',
    }))
    .sort((a: any, b: any) => a.name.localeCompare(b.name));

  return {
    activeWorkspaceId,
    workspaces: items,
  };
}
