import type { Session } from '@supabase/supabase-js';
import type { createClient as createServerClientFactory } from '@/lib/supabase/server';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

type SessionWithProviderTokens = Session & {
  provider_token?: string;
  provider_refresh_token?: string;
};

export async function getGoogleTokensFromSupabaseSession(supabase: SupabaseClient) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const typedSession = session as SessionWithProviderTokens | null;

  if (!typedSession?.provider_token) {
    return null;
  }

  return {
    access_token: typedSession.provider_token,
    refresh_token: typedSession.provider_refresh_token,
  };
}
