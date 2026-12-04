import type { User } from '@supabase/supabase-js';
import type { createClient as createServerClientFactory } from '@/lib/supabase/server';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

export type StoredGoogleAccount = {
  id: string;
  user_id: string;
  email_address: string;
  display_name: string | null;
  provider: string | null;
  access_token: string | null;
  refresh_token: string | null;
  is_primary: boolean | null;
  created_at: string | null;
};

export async function getStoredGoogleAccounts(supabase: SupabaseClient, user: User) {
  const { data, error } = await supabase
    .from('email_accounts')
    .select(
      'id, user_id, email_address, display_name, provider, access_token, refresh_token, is_primary, created_at'
    )
    .eq('user_id', user.id)
    .eq('provider', 'google')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load Google accounts: ${error.message}`);
  }

  return (data || []) as StoredGoogleAccount[];
}

export async function getPrimaryGoogleAccount(supabase: SupabaseClient, user: User) {
  const accounts = await getStoredGoogleAccounts(supabase, user);
  return accounts[0] || null;
}

export function getGoogleTokens(account: StoredGoogleAccount | null) {
  if (!account?.access_token) {
    return null;
  }

  return {
    access_token: account.access_token,
    refresh_token: account.refresh_token || undefined,
  };
}
