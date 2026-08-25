import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { normalizeNotificationState, updateNotificationState } from '@/lib/notifications';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const state = normalizeNotificationState(body?.state);
    const notification = await updateNotificationState({
      supabase,
      id: params.id,
      userId: user.id,
      state,
    });

    if (!notification) {
      return NextResponse.json({ success: false, error: 'Notification not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, notification });
  } catch (error: any) {
    console.error('Notification state update error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
