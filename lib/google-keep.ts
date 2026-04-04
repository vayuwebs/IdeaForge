import { oauth2Client } from '@/lib/gmail';

type GoogleTokens = {
  access_token: string;
  refresh_token?: string;
};

export type KeepNote = {
  name: string;
  title: string;
  text: string;
  updateTime?: string;
};

const KEEP_API_BASE = 'https://keep.googleapis.com/v1';

async function getAuthorizedAccessToken(tokens: GoogleTokens) {
  oauth2Client.setCredentials(tokens);
  const accessToken = await oauth2Client.getAccessToken();
  return accessToken.token || tokens.access_token;
}

function extractTextFromKeepNode(node: any): string {
  if (!node || typeof node !== 'object') {
    return '';
  }

  if (typeof node.text === 'string') {
    return node.text;
  }

  if (node.text && typeof node.text.text === 'string') {
    return node.text.text;
  }

  if (Array.isArray(node.list?.listItems)) {
    return node.list.listItems
      .map((item: any) => {
        const prefix = item.checked ? '[x] ' : '[ ] ';
        return `${prefix}${extractTextFromKeepNode(item)}`.trim();
      })
      .filter(Boolean)
      .join('\n');
  }

  return '';
}

function normalizeKeepNote(note: any): KeepNote {
  const text = extractTextFromKeepNode(note.body);
  return {
    name: note.name,
    title: note.title || 'Untitled Note',
    text,
    updateTime: note.updateTime,
  };
}

async function keepFetch(path: string, tokens: GoogleTokens, init?: RequestInit) {
  const accessToken = await getAuthorizedAccessToken(tokens);
  const response = await fetch(`${KEEP_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = `Google Keep request failed with ${response.status}`;
    try {
      const error = await response.json();
      message = error?.error?.message || message;
    } catch {}
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function listKeepNotes(tokens: GoogleTokens) {
  const notes: KeepNote[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      pageSize: '100',
      filter: 'trashed = false',
    });

    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const data = await keepFetch(`/notes?${params.toString()}`, tokens);
    for (const note of data?.notes || []) {
      notes.push(normalizeKeepNote(note));
    }
    pageToken = data?.nextPageToken || undefined;
  } while (pageToken);

  return notes;
}

export async function createKeepNote(tokens: GoogleTokens, payload: { title: string; text: string }) {
  const data = await keepFetch('/notes', tokens, {
    method: 'POST',
    body: JSON.stringify({
      title: payload.title || 'Untitled Note',
      body: {
        text: {
          text: payload.text || '',
        },
      },
    }),
  });

  return normalizeKeepNote(data);
}

export async function deleteKeepNote(tokens: GoogleTokens, noteName: string) {
  await keepFetch(`/${noteName}`, tokens, {
    method: 'DELETE',
  });
}

