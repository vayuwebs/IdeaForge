import type { User } from '@supabase/supabase-js';
import type { createClient as createBrowserClientFactory } from '@/lib/supabase/client';
import type { createClient as createServerClientFactory } from '@/lib/supabase/server';

type SupabaseClient =
  | ReturnType<typeof createServerClientFactory>
  | ReturnType<typeof createBrowserClientFactory>;

export async function ensureProfile(supabase: SupabaseClient, user: User) {
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'IdeaForge User';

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
