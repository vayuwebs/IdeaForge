import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('ai_actions')
      .select('id,command_text,action_type,action_detail,status,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) {
      throw new Error(error.message);
    }

    const grouped = new Map<string, any>();

    for (const item of data || []) {
      const threadId = item.action_detail?.meta?.threadId || item.id;
      if (!grouped.has(threadId)) {
        grouped.set(threadId, {
          id: threadId,
          latestCreatedAt: item.created_at,
          latestCommandText: item.command_text,
          latestActionType: item.action_type,
          latestAssistantMessage:
            item.action_detail?.assistantMessage ||
            item.action_detail?.data?.response ||
            item.action_detail?.data?.question ||
            '',
          items: [],
        });
      }

      grouped.get(threadId).items.push(item);
    }

    const threads = Array.from(grouped.values())
      .map((thread) => ({
        ...thread,
        items: [...thread.items].sort(
          (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
      }))
      .sort(
        (a: any, b: any) =>
          new Date(b.latestCreatedAt).getTime() - new Date(a.latestCreatedAt).getTime()
      );

    return NextResponse.json({
      success: true,
      history: threads,
    });
  } catch (error: any) {
    console.error('Command history load error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
