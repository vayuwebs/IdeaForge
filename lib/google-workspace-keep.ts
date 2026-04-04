import { JWT } from 'google-auth-library';

type GoogleTokens = {
  access_token: string;
};

function getConfiguredDomain() {
  return (process.env.GOOGLE_WORKSPACE_ALLOWED_DOMAIN || '').trim().toLowerCase();
}

function getUserDomain(email: string) {
  return email.split('@')[1]?.toLowerCase() || '';
}

export function getWorkspaceKeepConfiguration(email?: string | null) {
  const clientEmail = process.env.GOOGLE_WORKSPACE_SERVICE_ACCOUNT_EMAIL || '';
  const privateKey = process.env.GOOGLE_WORKSPACE_SERVICE_ACCOUNT_PRIVATE_KEY || '';
  const allowedDomain = getConfiguredDomain();
  const userDomain = email ? getUserDomain(email) : '';

  return {
    configured: Boolean(clientEmail && privateKey),
    allowedDomain: allowedDomain || null,
    emailAllowed: !allowedDomain || (Boolean(userDomain) && userDomain === allowedDomain),
    userDomain: userDomain || null,
  };
}

export async function getWorkspaceKeepTokensForUser(email?: string | null): Promise<GoogleTokens | null> {
  if (!email) {
    return null;
  }

  const config = getWorkspaceKeepConfiguration(email);
  if (!config.configured || !config.emailAllowed) {
    return null;
  }

  const clientEmail = process.env.GOOGLE_WORKSPACE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = process.env.GOOGLE_WORKSPACE_SERVICE_ACCOUNT_PRIVATE_KEY!.replace(/\\n/g, '\n');

  const client = new JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/keep'],
    subject: email,
  });

  const { access_token } = await client.authorize();
  if (!access_token) {
    return null;
  }

  return {
    access_token,
  };
}

