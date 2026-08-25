import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { isMissingRelationError } from '@/lib/supabase-schema';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { token } = await request.json();
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ success: false, error: 'FCM token is required.' }, { status: 400 });
    }

    const workspaceId = await getActiveWorkspaceId(supabase, user.id);
    const admin = createAdminClient();
    const { error } = await admin
      .from('notification_push_tokens')
      .upsert(
        {
          user_id: user.id,
          workspace_id: workspaceId,
          fcm_token: token,
          platform: 'web',
          user_agent: request.headers.get('user-agent') || null,
          last_seen_at: new Date().toISOString(),
          revoked_at: null,
        },
        { onConflict: 'fcm_token' }
      );

    if (error) {
      if (isMissingRelationError(error, 'notification_push_tokens')) {
        return NextResponse.json({ success: true, skipped: true });
      }

      throw new Error(error.message || 'Failed to save FCM token.');
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Push token save error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { token } = await request.json();
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ success: false, error: 'FCM token is required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from('notification_push_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('fcm_token', token);

    if (error && !isMissingRelationError(error, 'notification_push_tokens')) {
      throw new Error(error.message || 'Failed to revoke FCM token.');
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Push token revoke error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
