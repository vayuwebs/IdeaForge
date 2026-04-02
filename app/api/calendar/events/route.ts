import { NextResponse } from 'next/server';
import { listCalendarEvents } from '@/lib/google-calendar';
import { createMeetEvent } from '@/lib/google-meet';

// Use mock token for demonstration unless DB fetching is implemented
const DEMO_TOKENS = { access_token: 'mock_access_token' };

export async function GET(request: Request) {
  try {
    // Define an arbitrary window for fetching (current month)
    const timeMin = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const timeMax = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString();
    
    const events = await listCalendarEvents(DEMO_TOKENS, timeMin, timeMax);
    return NextResponse.json({ success: true, events });
  } catch (error: any) {
    console.error("Calendar GET error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { summary, description, start, end } = body;
    
    if (!summary || !start || !end) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
    }

    const event = await createMeetEvent(DEMO_TOKENS, summary, description, start, end);
    return NextResponse.json({ success: true, event });
  } catch (error: any) {
    console.error("Calendar POST error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
