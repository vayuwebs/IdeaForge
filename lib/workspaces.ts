import type { User } from '@supabase/supabase-js';
import { deriveUserFullName } from '@/lib/profiles';

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'workspace';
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

  const baseSlug = slugify(workspaceName);
  const workspaceSlug = `${baseSlug}-${user.id.slice(0, 6)}`;

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({
      name: workspaceName,
      slug: workspaceSlug,
      owner_id: user.id,
    })
    .select('id')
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

  return workspace.id;
}

export async function getActiveWorkspaceId(supabase: any, userId: string) {
  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  return data?.workspace_id || null;
}
