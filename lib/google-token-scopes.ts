type GoogleTokens = {
  access_token: string;
  refresh_token?: string;
};

export type GoogleTokenScopeInfo = {
  ok: boolean;
  scopes: string[];
  hasKeepScope: boolean;
  source: 'workspace_service_account' | 'stored_account' | 'session';
  error?: string;
};

async function inspectGoogleTokenScopes(
  tokens: GoogleTokens,
  source: 'workspace_service_account' | 'stored_account' | 'session'
): Promise<GoogleTokenScopeInfo> {
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(tokens.access_token)}`,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      const text = await response.text();
      return {
        ok: false,
        scopes: [],
        hasKeepScope: false,
        source,
        error: text || `Token inspection failed with ${response.status}`,
      };
    }

    const data = await response.json();
    const scopes = typeof data.scope === 'string' ? data.scope.split(' ').filter(Boolean) : [];

    return {
      ok: true,
      scopes,
      hasKeepScope: scopes.includes('https://www.googleapis.com/auth/keep'),
      source,
    };
  } catch (error: any) {
    return {
      ok: false,
      scopes: [],
      hasKeepScope: false,
      source,
      error: error?.message || 'Failed to inspect token scopes.',
    };
  }
}

export async function chooseGoogleKeepTokens(candidates: Array<{
  tokens: GoogleTokens | null;
  source: 'workspace_service_account' | 'stored_account' | 'session';
}>) {
  const availableCandidates = candidates.filter((candidate) => candidate.tokens?.access_token);
  const inspections = await Promise.all(
    availableCandidates.map((candidate) =>
      inspectGoogleTokenScopes(candidate.tokens as GoogleTokens, candidate.source)
    )
  );

  const keepScoped = inspections.find((inspection) => inspection.hasKeepScope);
  const fallback = availableCandidates[0] || null;

  if (keepScoped) {
    const chosen = availableCandidates.find((candidate) => candidate.source === keepScoped.source) || null;
    return {
      activeTokens: chosen?.tokens || null,
      selectedSource: keepScoped.source,
      inspections,
    };
  }

  return {
    activeTokens: fallback?.tokens || null,
    selectedSource: fallback?.source || null,
    inspections,
  };
}
