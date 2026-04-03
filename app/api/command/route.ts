import { NextResponse } from 'next/server';
import { parseCommandIntent } from '@/lib/owner-voice';
import { createClient } from '@/lib/supabase/server';
import { ensureProfile } from '@/lib/profiles';
import { createAdminClient } from '@/lib/supabase-admin';
import { resolveCommandQuery } from '@/lib/command-query';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
      await ensureProfile(supabase, user);
    } catch (profileError) {
      console.error('Command profile bootstrap failed with user client, retrying with admin:', profileError);
      try {
        const admin = createAdminClient();
        await ensureProfile(admin as any, user);
      } catch (adminProfileError) {
        console.error('Command profile bootstrap failed with admin client too:', adminProfileError);
      }
    }

    const { command } = await request.json();
    
    if (!command) {
      return NextResponse.json({ success: false, error: "Command string required" }, { status: 400 });
    }

    const parsed = await parseCommandIntent(command);
    const resolvedParsed =
      parsed.intent === 'QUERY'
        ? {
            ...parsed,
            data: await resolveCommandQuery(supabase, user, command),
          }
        : parsed;

    let actionLogError = null;

    try {
      const actionLogResult = await supabase.from('ai_actions').insert({
        user_id: user.id,
        command_text: command,
        action_type: resolvedParsed.intent,
        action_detail: resolvedParsed,
        status: 'parsed',
      });
      actionLogError = actionLogResult.error;
    } catch (insertError) {
      console.error('Command action log insert threw with user client, retrying with admin:', insertError);
      try {
        const admin = createAdminClient();
        const adminLogResult = await admin.from('ai_actions').insert({
          user_id: user.id,
          command_text: command,
          action_type: resolvedParsed.intent,
          action_detail: resolvedParsed,
          status: 'parsed',
        });
        actionLogError = adminLogResult.error;
      } catch (adminInsertError) {
        console.error('Command action log insert failed with admin client too:', adminInsertError);
      }
    }

    if (actionLogError) {
      console.error('Command action log failed:', actionLogError);
    }

    return NextResponse.json({ success: true, parsed: resolvedParsed });

  } catch (error: any) {
    console.error("Command AI Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
