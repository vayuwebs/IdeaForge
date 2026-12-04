import { google } from 'googleapis';
import { oauth2Client } from './gmail';

export async function createMeetEvent(tokens: any, summary: string, description: string, startTime: string, endTime: string) {
  if (!tokens || tokens.access_token === 'mock_access_token') {
    console.log('[MOCK MEET] Creating mock event with Meet link');
    return {
      id: 'mock-meet-' + Math.floor(Math.random() * 100),
      summary,
      hangoutLink: 'https://meet.google.com/abc-defg-hij',
      status: 'confirmed',
      start: { dateTime: startTime },
      end: { dateTime: endTime }
    };
  }

  oauth2Client.setCredentials(tokens);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  
  const eventData = {
    summary,
    description,
    start: { dateTime: startTime, timeZone: timezone },
    end: { dateTime: endTime, timeZone: timezone },
    conferenceData: {
      createRequest: {
        requestId: Math.random().toString(36).substring(7),
        conferenceSolutionKey: { type: 'hangoutsMeet' }
      }
    }
  };
  
  const res = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: eventData,
    conferenceDataVersion: 1
  });
  
  return res.data;
}
