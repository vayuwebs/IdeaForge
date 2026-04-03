import type { createClient as createServerClientFactory } from '@/lib/supabase/server';
import type { User } from '@supabase/supabase-js';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

function normalize(value: string | null | undefined) {
  return (value || '').trim().toLowerCase();
}

function normalizeSearchQuery(query: string) {
  return normalize(query)
    .replace(/\b(member|staff|teammate|team member|employee)\b/g, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreStaffCandidate(candidate: any, query: string) {
  const q = normalizeSearchQuery(query);
  if (!q) return 0;

  const fullName = normalize(candidate.full_name);
  const role = normalize(candidate.role);
  const department = normalize(candidate.department);
  const email = normalize(candidate.email);

  let score = 0;

  if (fullName === q) score += 100;
  if (fullName.includes(q)) score += 60;
  if (role.includes(q)) score += 40;
  if (department.includes(q)) score += 25;
  if (email.includes(q)) score += 30;

  const queryWords = q.split(/\s+/).filter(Boolean);
  for (const word of queryWords) {
    if (fullName.includes(word)) score += 20;
    if (role.includes(word)) score += 15;
    if (department.includes(word)) score += 10;
    if (email.includes(word)) score += 10;
  }

  return score;
}

export async function searchStaffCandidates(
  supabase: SupabaseClient,
  user: User,
  query: string,
  limit = 5
) {
  const trimmed = normalizeSearchQuery(query);
  if (!trimmed) return [];

  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to search staff: ${error.message}`);

  return (data || [])
    .map((candidate) => ({
      ...candidate,
      _score: scoreStaffCandidate(candidate, trimmed),
    }))
    .filter((candidate) => candidate._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, limit);
}
