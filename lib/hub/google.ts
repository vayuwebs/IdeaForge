export const scopes = {
  "Priority inbox": "gmail.readonly",
  "Google Tasks": "tasks",
  Calendar: "calendar.events.owned",
};
export type Service = keyof typeof scopes;
export type Session = { token: string; expires: number; email: string };
type ResponseToken = {
  access_token?: string;
  scope: string;
  expires_in: number;
};
type GIS = {
  accounts: {
    oauth2: {
      initTokenClient: (options: Record<string, unknown>) => {
        requestAccessToken: () => void;
      };
    };
  };
};
const sessions = new Map<string, Session>();
export function current(key: string) {
  const session = sessions.get(key);
  return session && session.expires > Date.now() ? session : undefined;
}
export function forget(key: string) {
  sessions.delete(key);
}

export async function connect(
  service: Service,
  key: string,
  clientId: string,
  hint: string,
) {
  const gis = (window as Window & { google?: GIS }).google;
  if (!gis) throw new Error("Google sign-in is still loading. Try again.");
  const scope = "https://www.googleapis.com/auth/" + scopes[service];
  const token = await new Promise<ResponseToken>((resolve, reject) => {
    gis.accounts.oauth2
      .initTokenClient({
        client_id: clientId,
        scope: "openid email " + scope,
        include_granted_scopes: false,
        hint,
        callback: resolve,
        error_callback: () => reject(new Error("Google sign-in cancelled.")),
      })
      .requestAccessToken();
  });
  if (!token.access_token || !token.scope.split(" ").includes(scope))
    throw new Error("Permission was not granted.");
  const session = {
    token: token.access_token,
    expires: Date.now() + Number(token.expires_in) * 1000,
    email: "",
  };
  const account = await google<{ email: string }>(
    session,
    "oauth2/v3/userinfo",
  );
  session.email = account.email;
  sessions.set(key, session);
  return session;
}

export async function google<T>(
  session: Session,
  path: string,
  method = "GET",
  body?: unknown,
  etag?: string,
): Promise<T> {
  if (session.expires <= Date.now())
    throw new Error("Google session expired. Reconnect to continue.");
  const headers: Record<string, string> = {
    Authorization: "Bearer " + session.token,
  };
  if (body) headers["Content-Type"] = "application/json";
  if (etag) headers["If-Match"] = etag;
  const response = await fetch("https://www.googleapis.com/" + path, {
    signal: AbortSignal.timeout(15000),
    method,
    headers,
    cache: "no-store",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    if (response.status === 412)
      throw new Error("This item changed on Google. Refresh first.");
    throw new Error(
      (await response.json()).error?.message || "Google request failed.",
    );
  }
  return response.json();
}

export async function allPages<T>(
  session: Session,
  path: string,
): Promise<T[]> {
  const results: T[] = [];
  let next = "";
  do {
    const page = await google<{ items?: T[]; nextPageToken?: string }>(
      session,
      path + (next ? "&pageToken=" + encodeURIComponent(next) : ""),
    );
    results.push(...(page.items || []));
    next = page.nextPageToken || "";
  } while (next);
  return results;
}
