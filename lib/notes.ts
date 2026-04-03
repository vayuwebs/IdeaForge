import type { createClient as createServerClientFactory } from '@/lib/supabase/server';
import type { User } from '@supabase/supabase-js';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

export async function findNoteForUser(
  supabase: SupabaseClient,
  user: User,
  options: { id?: string | null; title?: string | null }
) {
  if (options.id) {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id)
      .eq('id', options.id)
      .maybeSingle();

    if (error) throw new Error(`Failed to load note: ${error.message}`);
    return data;
  }

  const title = options.title?.trim();
  if (!title) return null;

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', user.id)
    .ilike('title', `%${title}%`)
    .order('created_at', { ascending: false })
    .limit(2);

  if (error) throw new Error(`Failed to search note: ${error.message}`);
  if (!data || data.length === 0) return null;
  if (data.length > 1) {
    throw new Error(`Multiple notes matched "${title}". Please be more specific.`);
  }

  return data[0];
}

export async function searchNoteCandidates(
  supabase: SupabaseClient,
  user: User,
  query: string,
  limit = 5
) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', user.id)
    .or(`title.ilike.%${trimmed}%,content.ilike.%${trimmed}%`)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to search notes: ${error.message}`);
  return data || [];
}
