import { google } from 'googleapis';

function getAppOrigin(origin?: string) {
  if (origin) {
    return origin.replace(/\/$/, '');
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`;
  }

  return 'http://localhost:3000';
}

function getRedirectUri(origin?: string) {
  const configuredRedirectUri = process.env.GOOGLE_REDIRECT_URI;
  const normalizedOrigin = getAppOrigin(origin);

  if (configuredRedirectUri) {
    const configuredIsLocalhost = configuredRedirectUri.includes('localhost');
    const originIsLocalhost = normalizedOrigin.includes('localhost');

    if (!(configuredIsLocalhost && !originIsLocalhost)) {
      return configuredRedirectUri;
    }
  }

  return `${normalizedOrigin}/api/auth/google/callback`;
}

function createOAuthClient(origin?: string) {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID || 'mock-client-id',
    process.env.GOOGLE_CLIENT_SECRET || 'mock-client-secret',
    getRedirectUri(origin)
  );
}

export const oauth2Client = createOAuthClient();

const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/keep'
];

export function getAuthUrl(state?: string, origin?: string) {
  // If no env keys, return our mock callback route to simulate the OAuth flow
  if (!process.env.GOOGLE_CLIENT_ID) {
    console.log('[MOCK GMAIL] Returning mock auth URL');
    const params = new URLSearchParams({ code: 'mock_authorization_code' });
    if (state) {
      params.set('state', state);
    }
    return `/api/auth/google/callback?${params.toString()}`;
  }

  const oauth2Client = createOAuthClient(origin);
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state,
  });
}

export async function getTokens(code: string, origin?: string) {
  if (code === 'mock_authorization_code') {
    console.log('[MOCK GMAIL] Exchanging mock code for tokens');
    return {
      tokens: {
        access_token: 'mock_access_token',
        refresh_token: 'mock_refresh_token',
        expiry_date: Date.now() + 3600000
      }
    };
  }
  const oauth2Client = createOAuthClient(origin);
  return await oauth2Client.getToken(code);
}

export async function getUserProfile(tokens: any) {
  if (tokens.access_token === 'mock_access_token') {
    return {
      email: 'demo.user@ideaforge.ai',
      id: 'mock-google-id',
      name: 'Demo User',
      verified_email: true
    };
  }
  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();
  return data;
}

export async function listEmails(tokens: any, maxResults = 10) {
  if (!tokens || tokens.access_token === 'mock_access_token') {
    return [
      { id: '1', snippet: "Please review the attached spreadsheet for next quarter's digital spend...", subject: 'Q3 Marketing Budget Approval', from: 'Sarah Lee', date: '10:45 AM', threadId: 'thread1' },
      { id: '2', snippet: "Hi there, touching base on the final redlines for the term sheet...", subject: 'Follow up on Series A terms', from: 'Investors Group', date: 'Yesterday', threadId: 'thread2' },
      { id: '3', snippet: "The drone test flight in Zone B went successfully with 0 incidents.", subject: 'Ops Update: Zone B', from: 'Operations Team', date: 'Oct 24', threadId: 'thread3' },
    ];
  }
  
  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
  const res = await gmail.users.messages.list({ userId: 'me', maxResults });
  
  const messages = [];
  if (res.data.messages) {
    for (const msg of res.data.messages) {
      if (!msg.id) continue;
      const detail = await gmail.users.messages.get({ userId: 'me', id: msg.id });
      const headers = detail.data.payload?.headers;
      const subject = headers?.find(h => h.name === 'Subject')?.value;
      const from = headers?.find(h => h.name === 'From')?.value;
      const internalDate = detail.data.internalDate ? Number(detail.data.internalDate) : null;
      messages.push({
        id: msg.id,
        threadId: msg.threadId,
        snippet: detail.data.snippet,
      subject,
      from,
      date: internalDate ? new Date(internalDate).toLocaleString() : undefined
      });
    }
  }
  return messages;
}

export async function sendEmail(tokens: any, to: string, subject: string, body: string) {
  if (!tokens || tokens.access_token === 'mock_access_token') {
    return {
      id: 'mock-sent-' + Math.floor(Math.random() * 1000),
      labelIds: ['SENT'],
      mock: true,
      to,
      subject,
    };
  }

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

  const raw = [
    `To: ${to}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    `Subject: ${subject}`,
    '',
    body,
  ].join('\n');

  const encodedMessage = Buffer.from(raw)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const response = await gmail.users.messages.send({
    userId: 'me',
    requestBody: {
      raw: encodedMessage,
    },
  });

  return response.data;
}
