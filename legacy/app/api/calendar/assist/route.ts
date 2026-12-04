import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserDisplayName } from '@/lib/profiles';
import { getOrSetCached } from '@/lib/cache';
import { startTimer } from '@/lib/perf';
import { generateMeetingAgenda, generateMeetingPrepBrief } from '@/lib/meeting-ai';

function buildWorkspaceSummary(data: {
  tasks: any[];
  notes: any[];
  ideas: any[];
  staff: any[];
}) {
  return [
    `${data.tasks.length} active tasks tracked.`,
    `${data.notes.length} recent notes available.`,
    `${data.ideas.length} recent ideas evaluated.`,
    `${data.staff.length} staff members in the directory.`,
  ].join(' ');
}

export async function POST(request: Request) {
  const timer = startTimer('api.calendar.assist');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { mode, event } = await request.json();
    if (!mode || !event?.summary) {
      return NextResponse.json({ success: false, error: 'Meeting title is required.' }, { status: 400 });
    }

    const ownerName = await getUserDisplayName(supabase, user);
    const [{ value: tasks }, { value: notes }, { value: ideas }, { value: staff }] = await Promise.all([
      getOrSetCached(`calendar-assist:tasks:${user.id}`, 15_000, async () => {
        const { data } = await supabase
          .from('tasks')
          .select('title,status,priority,due_date')
          .eq('user_id', user.id)
          .neq('status', 'done')
          .order('created_at', { ascending: false })
          .limit(8);
        return data || [];
      }),
      getOrSetCached(`calendar-assist:notes:${user.id}`, 15_000, async () => {
        const { data } = await supabase
          .from('notes')
          .select('title,category,content')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(6);
        return data || [];
      }),
      getOrSetCached(`calendar-assist:ideas:${user.id}`, 15_000, async () => {
        const { data } = await supabase
          .from('ideas')
          .select('title,overall_score,result_json')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5);
        return data || [];
      }),
      getOrSetCached(`calendar-assist:staff:${user.id}`, 15_000, async () => {
        const { data } = await supabase
          .from('staff')
          .select('full_name,role,department')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(8);
        return data || [];
      }),
    ]);

    const context = {
      ownerName,
      summary: buildWorkspaceSummary({ tasks, notes, ideas, staff }),
      recentTasks: tasks,
      recentNotes: notes,
      recentIdeas: ideas.map((idea: any) => ({
        title: idea.title || null,
        overall_score: idea.overall_score ?? null,
        summary: idea.result_json?.summary || null,
      })),
      staff,
    };

    const result =
      mode === 'prep'
        ? await generateMeetingPrepBrief(event, context)
        : await generateMeetingAgenda(event, context);

    timer.end({ mode, mock: result.mock });
    return NextResponse.json({ success: true, text: result.text, mock: result.mock });
  } catch (error: any) {
    console.error('Calendar assist error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
