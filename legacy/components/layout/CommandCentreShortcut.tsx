"use client";

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import { getCommandTaskDescription, getCommandTaskTitle } from '@/lib/command-task';
import { useGlobalActionLock } from '@/components/ui/action-lock-provider';

type HistoryItem =
  | { type: 'user'; text: string }
  | { type: 'ai'; text: string };

type ParsedTaskIntent = {
  intent?: string;
  originalCommand?: string;
  data?: {
    operation?: string | null;
    selectedTaskId?: string | null;
    title?: string | null;
    priority?: string | null;
    dueDate?: string | null;
    description?: string | null;
    status?: string | null;
    similarTasks?: Array<{ id?: string | null; title?: string | null }>;
  };
};

function createThreadId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `thread-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CommandCentreShortcut() {
  const pathname = usePathname();
  const router = useRouter();
  const { runWithActionLock } = useGlobalActionLock();
  const [isOpen, setIsOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [threadId] = useState(() => createThreadId());
  const scrollRef = useRef<HTMLDivElement>(null);

  const shouldShow =
    Boolean(pathname) &&
    pathname.startsWith('/management/') &&
    pathname !== '/management';

  const recentConversation = useMemo(
    () =>
      history.slice(-8).map((item) => ({
        role: item.type === 'user' ? 'user' : 'assistant',
        text: item.text,
      })),
    [history]
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isLoading, isOpen]);

  if (!shouldShow) {
    return null;
  }

  const executeTaskIntent = async (parsed: ParsedTaskIntent) => {
    const operation = parsed.data?.operation || 'create';
    const normalizedTitle = getCommandTaskTitle(parsed);
    const body = {
      id: parsed.data?.selectedTaskId || null,
      title: normalizedTitle,
      priority: parsed.data?.priority || 'medium',
      dueDate: parsed.data?.dueDate || null,
      description: getCommandTaskDescription(parsed, normalizedTitle),
      status: parsed.data?.status || 'todo',
    };

    if (
      operation !== 'create' &&
      !body.id &&
      Array.isArray(parsed.data?.similarTasks) &&
      parsed.data.similarTasks.length > 0
    ) {
      throw new Error('Select the matching task from the full Command Centre before editing or deleting it.');
    }

    const data = await runWithActionLock(
      operation === 'delete'
        ? 'Deleting task...'
        : operation === 'update'
          ? 'Updating task...'
          : 'Creating task...',
      async () => {
        const res = await fetch('/api/tasks', {
          method: operation === 'delete' ? 'DELETE' : operation === 'update' ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        return res.json();
      }
    );

    if (!data.success) {
      throw new Error(data.error || 'Failed to save the task.');
    }

    router.refresh();

    if (operation === 'delete') {
      return `${body.title} has been removed and the task board is updated.`;
    }

    if (operation === 'update') {
      return `${body.title} has been updated and the task board is refreshed.`;
    }

    return `${body.title} has been created and will now appear in Tasks.`;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = command.trim();
    if (!trimmed || isLoading) {
      return;
    }

    setHistory((current) => [...current, { type: 'user', text: trimmed }]);
    setCommand('');
    setIsLoading(true);

    try {
      const data = await runWithActionLock('Processing command...', async () => {
        const res = await fetch('/api/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            command: trimmed,
            recentConversation,
            threadId,
          }),
        });
        return res.json();
      });

      const assistantText =
        data?.parsed?.assistantMessage ||
        data?.parsed?.data?.response ||
        data?.parsed?.data?.question ||
        data?.error ||
        'I could not process that command.';

      setHistory((current) => [...current, { type: 'ai', text: assistantText }]);

      if (data?.success && data?.parsed?.intent === 'TASK') {
        const taskFollowUp = await executeTaskIntent(data.parsed as ParsedTaskIntent);
        setHistory((current) => [...current, { type: 'ai', text: taskFollowUp }]);
      }
    } catch (error) {
      console.error('Command shortcut request failed:', error);
      setHistory((current) => [
        ...current,
        { type: 'ai', text: 'Something went wrong while contacting Command Centre.' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open Command Centre"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#2f6fb7] text-white shadow-[0_18px_36px_rgba(47,111,183,0.28)] transition-all hover:bg-[#245d9c] hover:shadow-[0_22px_44px_rgba(47,111,183,0.32)] md:bottom-6 md:right-6"
      >
        <Sparkles className="h-5 w-5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/15 backdrop-blur-[1px]">
          <button
            type="button"
            aria-label="Close Command Centre"
            className="absolute inset-0 h-full w-full cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-5">
              <div>
                <div className="flex items-center gap-2 text-[#2f6fb7]">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-[0.18em]">Command Centre</span>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-[#243041]">Ask from anywhere</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create tasks, draft actions, or ask a workspace question without leaving this page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#f8fafc] px-5 py-5">
              {history.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-4 text-sm leading-7 text-slate-500">
                  Try: <span className="font-medium text-slate-700">create a task for Friday</span>,{' '}
                  <span className="font-medium text-slate-700">summarize what is urgent</span>, or{' '}
                  <span className="font-medium text-slate-700">draft an email reply</span>.
                </div>
              ) : (
                history.map((item, index) => (
                  <div
                    key={`${item.type}-${index}`}
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm ${
                      item.type === 'user'
                        ? 'ml-auto bg-[#2f6fb7] text-white'
                        : 'bg-white text-slate-700 ring-1 ring-[rgba(169,180,185,0.12)]'
                    }`}
                  >
                    {item.text}
                  </div>
                ))
              )}

              {isLoading && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 ring-1 ring-[rgba(169,180,185,0.12)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Thinking...
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-white px-5 py-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <textarea
                  value={command}
                  onChange={(event) => setCommand(event.target.value)}
                  placeholder="Type a task, request, or question..."
                  rows={4}
                  className="w-full resize-none rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#243041] focus:outline-none focus:ring-2 focus:ring-[#2f6fb7]/20"
                />
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href="/management"
                    className="text-sm font-medium text-[#2f6fb7] transition-colors hover:text-[#245d9c]"
                  >
                    Open full Command Centre
                  </Link>
                  <button
                    type="submit"
                    disabled={isLoading || !command.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2f6fb7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#245d9c] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send
                  </button>
                </div>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
