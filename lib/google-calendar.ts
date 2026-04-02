import { google } from 'googleapis';
import { oauth2Client } from './gmail';

export async function listCalendarEvents(tokens: any, timeMin: string, timeMax: string) {
  if (!tokens || tokens.access_token === 'mock_access_token') {
    console.log('[MOCK CALENDAR] Returning mock events');
    // Using simple day numbers to map easily into the UI mock for October
    return [
      { id: 'c1', summary: 'Client Demo: Fintech Corp', start: { dateTime: '2026-10-15T11:30:00Z' }, end: { dateTime: '2026-10-15T12:00:00Z' }, mockDay: 15 },
      { id: 'c2', summary: 'Alpha Sync', start: { dateTime: '2026-10-15T14:00:00Z' }, end: { dateTime: '2026-10-15T15:00:00Z' }, mockDay: 15 },
      { id: 'c3', summary: 'Board Meeting', start: { dateTime: '2026-10-20T09:00:00Z' }, end: { dateTime: '2026-10-20T10:30:00Z' }, mockDay: 20 }
    ];
  }
  
  oauth2Client.setCredentials(tokens);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  
  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: 'startTime',
  });
  
  return res.data.items || [];
}
