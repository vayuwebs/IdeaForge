import type { createClient as createServerClientFactory } from '@/lib/supabase/server';
import type { User } from '@supabase/supabase-js';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'] as const;

export function normalizeTaskStatus(status: string | null | undefined) {
  if (!status) return null;

  const normalized = status.toLowerCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, (typeof TASK_STATUSES)[number]> = {
    todo: 'todo',
    to_do: 'todo',
    pending: 'todo',
    in_progress: 'in_progress',
    progress: 'in_progress',
    doing: 'in_progress',
    review: 'review',
    in_review: 'review',
    done: 'done',
    complete: 'done',
    completed: 'done',
  };

  return aliases[normalized] || null;
}

export async function findTaskForUser(
  supabase: SupabaseClient,
  user: User,
  options: { id?: string | null; title?: string | null }
) {
  if (options.id) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('id', options.id)
      .maybeSingle();

    if (error) throw new Error(`Failed to load task: ${error.message}`);
    return data;
  }

  const title = options.title?.trim();
  if (!title) return null;

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', user.id)
    .ilike('title', `%${title}%`)
    .order('created_at', { ascending: false })
    .limit(2);

  if (error) throw new Error(`Failed to search task: ${error.message}`);

  if (!data || data.length === 0) return null;
  if (data.length > 1) {
    throw new Error(`Multiple tasks matched "${title}". Please be more specific.`);
  }

  return data[0];
}

export async function searchTaskCandidates(
  supabase: SupabaseClient,
  user: User,
  query: string,
  limit = 5
) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', user.id)
    .ilike('title', `%${trimmed}%`)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to search task: ${error.message}`);
  return data || [];
}
