import { NextResponse } from 'next/server';
import { listCalendarEvents } from '@/lib/google-calendar';
import { createMeetEvent } from '@/lib/google-meet';
import { createClient } from '@/lib/supabase/server';
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { invalidateCachePrefix } from '@/lib/cache';
import { startTimer } from '@/lib/perf';

function normalizeDateTimeInput(value: string) {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString();
}

export async function GET(request: Request) {
  const timer = startTimer('api.calendar.list');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeMin =
      searchParams.get('timeMin') ||
      new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const timeMax =
      searchParams.get('timeMax') ||
      new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString();

    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const account = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(account);
    const events = activeTokens ? await listCalendarEvents(activeTokens, timeMin, timeMax) : [];
    timer.end({ count: events.length });
    return NextResponse.json({ success: true, events });
  } catch (error: any) {
    console.error("Calendar GET error:", error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const timer = startTimer('api.calendar.create');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { summary, description, start, end } = body;
    
    if (!summary || !start || !end) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
    }

    const normalizedStart = normalizeDateTimeInput(start);
    const normalizedEnd = normalizeDateTimeInput(end);

    if (!normalizedStart || !normalizedEnd) {
      return NextResponse.json(
        { success: false, error: 'Please provide valid start and end date/time values.' },
        { status: 400 }
      );
    }

    if (new Date(normalizedEnd).getTime() <= new Date(normalizedStart).getTime()) {
      return NextResponse.json(
        { success: false, error: 'End time must be after start time.' },
        { status: 400 }
      );
    }

    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const account = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(account);

    if (!activeTokens) {
      return NextResponse.json(
        { success: false, error: 'Connect a Google account before creating calendar events.' },
        { status: 400 }
      );
    }

    const event = await createMeetEvent(activeTokens, summary, description, normalizedStart, normalizedEnd);
    invalidateCachePrefix(`calendar:${user.id}:`);
    timer.end();
    return NextResponse.json({ success: true, event });
  } catch (error: any) {
    const providerMessage =
      error?.response?.data?.error?.message ||
      error?.errors?.[0]?.message ||
      error.message;

    console.error("Calendar POST error:", error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: providerMessage }, { status: 500 });
  }
}
