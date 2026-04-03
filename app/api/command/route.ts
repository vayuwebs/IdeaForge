import { NextResponse } from 'next/server';
import { parseCommandIntent } from '@/lib/owner-voice';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { resolveCommandQuery } from '@/lib/command-query';
import { searchTaskCandidates } from '@/lib/tasks';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { command } = await request.json();
    
    if (!command) {
      return NextResponse.json({ success: false, error: "Command string required" }, { status: 400 });
    }

    const parsed = await parseCommandIntent(command);
    let resolvedParsed = parsed;

    if (parsed.intent === 'QUERY') {
      resolvedParsed = {
        ...parsed,
        data: await resolveCommandQuery(supabase, user, command),
      };
    }

    if (parsed.intent === 'TASK' && ['update', 'delete'].includes(parsed.data?.operation || '')) {
      try {
        const similarTasks = await searchTaskCandidates(
          supabase,
          user,
          parsed.data?.title || '',
          5
        );
        resolvedParsed = {
          ...parsed,
          data: {
            ...parsed.data,
            similarTasks: similarTasks.map((task) => ({
              id: task.id,
              title: task.title,
              status: task.status,
              due_date: task.due_date,
            })),
          },
        };
      } catch (taskSearchError) {
        console.error('Command task search failed:', taskSearchError);
      }
    }

    void (async () => {
      try {
        const admin = createAdminClient();
        const { error } = await admin.from('ai_actions').insert({
          user_id: user.id,
          command_text: command,
          action_type: resolvedParsed.intent,
          action_detail: resolvedParsed,
          status: 'parsed',
        });

        if (error) {
          console.error('Command action log failed:', error);
        }
      } catch (logError) {
        console.error('Command action log insert failed:', logError);
      }
    })();

    return NextResponse.json({ success: true, parsed: resolvedParsed });

  } catch (error: any) {
    console.error("Command AI Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
