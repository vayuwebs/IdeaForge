import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { listNotifications, markAllNotificationsRead } from '@/lib/notifications';

export async function GET(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit') || '12');

    const notifications = await listNotifications({
      supabase,
      userId: user.id,
      limit: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 50) : 12,
    });

    return NextResponse.json({ success: true, notifications });
  } catch (error: any) {
    console.error('Notifications load error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (body?.action !== 'mark_all_read') {
      return NextResponse.json({ success: false, error: 'Unsupported notification action.' }, { status: 400 });
    }

    const updatedCount = await markAllNotificationsRead({
      supabase,
      userId: user.id,
    });

    return NextResponse.json({ success: true, updatedCount });
  } catch (error: any) {
    console.error('Notifications update error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
