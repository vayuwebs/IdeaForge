import type { User } from '@supabase/supabase-js';
import type { createClient as createBrowserClientFactory } from '@/lib/supabase/client';
import type { createClient as createServerClientFactory } from '@/lib/supabase/server';

type SupabaseClient =
  | ReturnType<typeof createServerClientFactory>
  | ReturnType<typeof createBrowserClientFactory>;

export function deriveUserFullName(user: User | null | undefined) {
  if (!user) return 'IdeaForge User';

  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'IdeaForge User'
  );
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
  const fullName = deriveUserFullName(user);

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        full_name: fullName,
      },
      { onConflict: 'id' }
    );

  if (error) {
    throw new Error(`Failed to ensure profile: ${error.message}`);
  }
}
