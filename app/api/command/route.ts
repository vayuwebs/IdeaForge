import { NextResponse } from 'next/server';
import {
  generateActionAssistantMessage,
  generateConversationalResponse,
  generateEmailActionDraft,
  parseCommandIntent,
  reviseActiveAction,
  shouldReviseActiveAction,
} from '@/lib/owner-voice';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { canResolveCommandQuery, resolveCommandQuery } from '@/lib/command-query';
import { searchTaskCandidates } from '@/lib/tasks';
import { searchStaffCandidates } from '@/lib/staff';
import { searchNoteCandidates } from '@/lib/notes';
import { startTimer } from '@/lib/perf';
import { getOrSetCached } from '@/lib/cache';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { listCalendarEvents } from '@/lib/google-calendar';
import { getUserDisplayName } from '@/lib/profiles';

async function buildWorkspaceSnapshot(supabase: ReturnType<typeof createClient>, user: any) {
  const [{ value: staff }, { value: tasks }, { value: notes }, { value: expenses }, { value: ideas }] = await Promise.all([
    getOrSetCached(`agent:staff:${user.id}`, 15_000, async () => {
      const { data } = await supabase.from('staff').select('full_name,role,department,email').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8);
      return data || [];
    }),
    getOrSetCached(`agent:tasks:${user.id}`, 10_000, async () => {
      const { data } = await supabase.from('tasks').select('title,status,priority').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8);
      return data || [];
    }),
    getOrSetCached(`agent:notes:${user.id}`, 15_000, async () => {
      const { data } = await supabase.from('notes').select('title,category').eq('user_id', user.id).order('created_at', { ascending: false }).limit(6);
      return data || [];
    }),
    getOrSetCached(`agent:finance:${user.id}`, 15_000, async () => {
      const { data } = await supabase
        .from('expenses')
        .select('amount,currency,description,expense_date')
        .eq('user_id', user.id)
        .order('expense_date', { ascending: false })
        .limit(50);
      return data || [];
    }),
    getOrSetCached(`agent:ideas:${user.id}`, 20_000, async () => {
      const { data } = await supabase
        .from('ideas')
        .select('title,overall_score,result_json')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(8);
      return data || [];
    }),
  ]);

  const totalIncome = expenses.filter((item: any) => Number(item.amount) > 0).reduce((sum: number, item: any) => sum + Number(item.amount), 0);
  const totalExpenses = expenses.filter((item: any) => Number(item.amount) < 0).reduce((sum: number, item: any) => sum + Math.abs(Number(item.amount)), 0);
  const finance = {
    balance: totalIncome - totalExpenses,
    income: totalIncome,
    expenses: totalExpenses,
    currency: expenses[0]?.currency || 'INR',
    recentEntries: (expenses || []).slice(0, 5).map((entry: any) => ({
      description: entry.description || null,
      amount: Number(entry.amount),
      expense_date: entry.expense_date || null,
    })),
  };

  let calendar = { connected: false, upcoming: [] as Array<{ summary?: string | null; startsAt?: string | null }> };
  try {
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const account = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(account);
    if (activeTokens) {
      const now = new Date();
      const timeMax = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const { value: events } = await getOrSetCached(
        `agent:calendar:${user.id}:${now.toISOString().slice(0, 10)}`,
        30_000,
        () => listCalendarEvents(activeTokens, now.toISOString(), timeMax.toISOString())
      );
      calendar = {
        connected: true,
        upcoming: (events || []).slice(0, 6).map((event: any) => ({
          summary: event.summary || null,
          startsAt: event.start?.dateTime || event.start?.date || null,
        })),
      };
    }
  } catch (calendarError) {
    console.error('Command snapshot calendar load failed:', calendarError);
  }

  return {
    staff,
    tasks,
    notes,
    finance,
    calendar,
    ideas: (ideas || []).map((idea: any) => ({
      title: idea.title || null,
      overall_score: idea.overall_score ?? null,
      summary: idea.result_json?.summary || null,
    })),
  };
}

function createCrossAppFollowUpAction(command: string, activeActionContext: any) {
  if (!activeActionContext?.intent) {
    return null;
  }

  const lower = command.toLowerCase();

  if (
    activeActionContext.intent === 'EMAIL' &&
    (lower.includes('schedule') || lower.includes('meeting') || lower.includes('call') || lower.includes('sync')) &&
    (lower.includes('just emailed') || lower.includes('same person') || lower.includes('recipient') || lower.includes('them') || lower.includes('follow-up'))
  ) {
    const recipientName =
      activeActionContext.data?.selectedRecipientName ||
      activeActionContext.data?.recipientHint ||
      activeActionContext.data?.to;

    if (!recipientName) {
      return {
        intent: 'CLARIFY',
        data: {
          question: 'Who should I schedule the meeting with?',
          suggestedIntent: 'MEETING',
        },
        originalCommand: command,
      };
    }

    const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    startsAt.setHours(14, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
    const cleanRecipient = String(recipientName).split('@')[0].trim();
    const emailSubject = activeActionContext.data?.subject ? ` re: ${activeActionContext.data.subject}` : '';

    return {
      intent: 'MEETING',
      data: {
        title: `Follow-up with ${cleanRecipient}`,
        time: startsAt.toLocaleString(),
        duration: '1 Hour',
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        relatedRecipient: cleanRecipient,
        relatedEmailSubject: activeActionContext.data?.subject || null,
      },
      originalCommand: `Schedule a follow-up meeting with ${cleanRecipient}${emailSubject}`,
    };
  }

  if (
    activeActionContext.intent === 'NOTE' &&
    (
      (lower.includes('turn') && lower.includes('task')) ||
      (lower.includes('convert') && lower.includes('task')) ||
      (lower.includes('create') && lower.includes('task') && lower.includes('note')) ||
      (lower.includes('make') && lower.includes('task')) ||
      (lower.includes('remind') && lower.includes('this note'))
    )
  ) {
    const noteTitle = activeActionContext.data?.selectedNoteTitle || activeActionContext.data?.title || 'Follow up on note';
    const noteContent = activeActionContext.data?.content || '';
    const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    return {
      intent: 'TASK',
      data: {
        title: String(noteTitle).replace(/^Note:\s*/i, '').trim() || 'Follow up on note',
        priority: 'Medium',
        assignee: 'Owner',
        dueDate: dueDate.toISOString(),
        operation: 'create',
        status: 'todo',
        description: noteContent ? `Created from note:\n${noteContent}` : 'Created from note in Command Centre.',
        sourceNoteTitle: noteTitle,
      },
      originalCommand: command,
    };
  }

  return null;
}

export async function POST(request: Request) {
  const timer = startTimer('api.command');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { command, pendingContext, activeActionContext, recentConversation, threadId } = await request.json();
    
    if (!command) {
      return NextResponse.json({ success: false, error: "Command string required" }, { status: 400 });
    }

    const workspaceSnapshot = await buildWorkspaceSnapshot(supabase, user);
    const ownerName = await getUserDisplayName(supabase, user);
    const crossAppAction = createCrossAppFollowUpAction(command, activeActionContext);
    const revisedAction = shouldReviseActiveAction(command, activeActionContext)
      ? await reviseActiveAction(command, activeActionContext, recentConversation)
      : null;
    const parsed = crossAppAction
      ? crossAppAction
      : revisedAction
      ? {
          ...revisedAction,
          originalCommand: activeActionContext?.originalCommand || command,
        }
      : await parseCommandIntent(command, workspaceSnapshot, pendingContext, recentConversation, ownerName);
    let resolvedParsed = parsed;

    if (parsed.intent === 'QUERY') {
      if (canResolveCommandQuery(command)) {
        resolvedParsed = {
          ...parsed,
          data: await resolveCommandQuery(supabase, user, command),
        };
      } else {
        resolvedParsed = {
          intent: 'CHAT',
          data: {
            response: await generateConversationalResponse(command, workspaceSnapshot, recentConversation),
          },
          originalCommand: command,
        };
      }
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

    if (resolvedParsed.intent === 'NOTE' && ['update', 'delete'].includes(resolvedParsed.data?.operation || '')) {
      try {
        const similarNotes = await searchNoteCandidates(
          supabase,
          user,
          resolvedParsed.data?.title || resolvedParsed.data?.content || '',
          5
        );
        const autoResolvedNote = similarNotes.length === 1 ? similarNotes[0] : null;
        resolvedParsed = {
          ...resolvedParsed,
          data: {
            ...resolvedParsed.data,
            ...(autoResolvedNote
              ? {
                  selectedNoteId: autoResolvedNote.id,
                  selectedNoteTitle: autoResolvedNote.title,
                  title: resolvedParsed.data?.title || autoResolvedNote.title,
                  content:
                    resolvedParsed.data?.operation === 'delete'
                      ? resolvedParsed.data?.content
                      : resolvedParsed.data?.content || autoResolvedNote.content,
                  category: resolvedParsed.data?.category || autoResolvedNote.category,
                }
              : {}),
            similarNotes: similarNotes.map((note) => ({
              id: note.id,
              title: note.title,
              category: note.category,
              content: note.content,
            })),
          },
        };
      } catch (noteSearchError) {
        console.error('Command note search failed:', noteSearchError);
      }
    }

    if (resolvedParsed.intent === 'EMAIL') {
      const emailValue = String(resolvedParsed.data?.to || '').trim();
      const recipientHint = String(
        resolvedParsed.data?.recipientHint || resolvedParsed.data?.to || ''
      ).trim();
      const hasDirectEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(emailValue);

      if (!hasDirectEmail && recipientHint) {
        try {
          const similarRecipients = await searchStaffCandidates(supabase, user, recipientHint, 5);
          const autoResolvedRecipient = similarRecipients.length === 1 ? similarRecipients[0] : null;
          resolvedParsed = {
            ...resolvedParsed,
            data: {
              ...resolvedParsed.data,
              ...(autoResolvedRecipient
                ? {
                    to: autoResolvedRecipient.email,
                    selectedRecipientId: autoResolvedRecipient.id,
                    selectedRecipientName: autoResolvedRecipient.full_name,
                    selectedRecipientEmail: autoResolvedRecipient.email,
                  }
                : {}),
              similarRecipients: similarRecipients.map((staff) => ({
                id: staff.id,
                full_name: staff.full_name,
                email: staff.email,
                role: staff.role,
                department: staff.department,
              })),
            },
          };
        } catch (staffSearchError) {
          console.error('Command staff search failed:', staffSearchError);
        }
      }

      const draftRecipient =
        resolvedParsed.data?.selectedRecipientName ||
        resolvedParsed.data?.recipientHint ||
        resolvedParsed.data?.to ||
        '';
      const draftInstruction =
        resolvedParsed.data?.bodyInstruction ||
        resolvedParsed.data?.draft ||
        command;

      const generatedEmail = await generateEmailActionDraft(
        draftInstruction,
        draftRecipient,
        workspaceSnapshot,
        ownerName
      );
      resolvedParsed = {
        ...resolvedParsed,
        data: {
          ...resolvedParsed.data,
          bodyInstruction: resolvedParsed.data?.bodyInstruction || generatedEmail.bodyInstruction || command,
          subject: generatedEmail.subject,
          draft: generatedEmail.draft,
        },
      };
    }

    resolvedParsed = {
      ...resolvedParsed,
      assistantMessage:
        resolvedParsed.intent === 'CHAT'
          ? resolvedParsed.data?.response
          : resolvedParsed.intent === 'CLARIFY'
            ? resolvedParsed.data?.question
            : await generateActionAssistantMessage(resolvedParsed),
      pendingContext:
        resolvedParsed.intent === 'CLARIFY'
          ? {
              originalCommand: pendingContext?.originalCommand || resolvedParsed.originalCommand || command,
              intent: resolvedParsed.intent,
              question: resolvedParsed.data?.question,
              suggestedIntent: resolvedParsed.data?.suggestedIntent,
            }
          : null,
    };

    void (async () => {
      try {
        const admin = createAdminClient();
        const { error } = await admin.from('ai_actions').insert({
          user_id: user.id,
          command_text: command,
          action_type: resolvedParsed.intent,
          action_detail: {
            ...resolvedParsed,
            meta: {
              ...(resolvedParsed?.meta || {}),
              threadId: threadId || null,
            },
          },
          status: 'parsed',
        });

        if (error) {
          console.error('Command action log failed:', error);
        }
      } catch (logError) {
        console.error('Command action log insert failed:', logError);
      }
    })();

    timer.end({ intent: resolvedParsed.intent });
    return NextResponse.json({ success: true, parsed: resolvedParsed });

  } catch (error: any) {
    console.error("Command AI Error:", error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
