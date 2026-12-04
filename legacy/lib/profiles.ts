import type { SupabaseClient, User } from '@supabase/supabase-js';

export function deriveUserFullName(user: User | null | undefined) {
  if (!user) return 'IdeaForge User';

  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'IdeaForge User'
  );
}

export function buildProfileRecord(user: User) {
  return {
    id: user.id,
    full_name: deriveUserFullName(user),
  };
}

export async function getUserDisplayName(supabase: SupabaseClient, user: User) {
  const fallbackName = deriveUserFullName(user);
  const { data } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single();

  return data?.full_name || fallbackName;
}

export async function ensureProfile(supabase: SupabaseClient, user: User) {
  const { error } = await supabase
    .from('profiles')
    .upsert(buildProfileRecord(user), { onConflict: 'id' });

  if (error) {
    throw new Error(`Failed to ensure profile: ${error.message}`);
  }
}
