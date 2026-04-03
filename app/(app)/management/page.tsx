"use client";

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Mail, Calendar, CheckSquare, Loader2, Sparkles, User, Fingerprint, Shield, Cloud, CreditCard, CheckCircle2 } from 'lucide-react';
import { FeedbackAction } from '@/components/ui/feedback-action';
import { SubscriptionCalendar, type SubscriptionDay } from '@/components/ui/subscription-calendar';

const SUBSCRIPTION_MONTHS = [
  {
    month: 'April',
    year: 2026,
    monthlyTotal: 2147,
    subscriptionsCount: 8,
    newCount: 2,
    days: [
      { date: 30, isMuted: true },
      { date: 31, isMuted: true },
      { date: 1, indicators: [<span key="apr1" className="h-1.5 w-1.5 rounded-full bg-amber-400" />] },
      { date: 2 },
      { date: 3, isLogo: [<Shield key="shield" className="h-3 w-3 text-blue-600" />] },
      { date: 4 },
      { date: 5 },
      { date: 6 },
      { date: 7 },
      { date: 8, isLogo: [<Cloud key="cloud" className="h-3 w-3 text-sky-500" />] },
      { date: 9 },
      { date: 10 },
      { date: 11, indicators: [<span key="apr11" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />] },
      { date: 12 },
      { date: 13 },
      { date: 14, isLogo: [<CreditCard key="card" className="h-3 w-3 text-violet-500" />] },
      { date: 15 },
      { date: 16 },
      { date: 17 },
      { date: 18 },
      { date: 19 },
      { date: 20, indicators: [<span key="apr20" className="h-1.5 w-1.5 rounded-full bg-rose-500" />] },
      { date: 21 },
      { date: 22 },
      { date: 23, isLogo: [<Cloud key="cloud2" className="h-3 w-3 text-cyan-500" />] },
      { date: 24 },
      { date: 25 },
      { date: 26 },
      { date: 27 },
      { date: 28, isLogo: [<Shield key="shield2" className="h-3 w-3 text-indigo-500" />] },
      { date: 29 },
      { date: 30, indicators: [<span key="apr30" className="h-1.5 w-1.5 rounded-full bg-orange-500" />] },
      { date: 1, isMuted: true },
      { date: 2, isMuted: true },
      { date: 3, isMuted: true },
      { date: 4, isMuted: true },
    ] satisfies SubscriptionDay[],
  },
  {
    month: 'May',
    year: 2026,
    monthlyTotal: 2389,
    subscriptionsCount: 9,
    newCount: 1,
    days: [
      { date: 27, isMuted: true },
      { date: 28, isMuted: true },
      { date: 29, isMuted: true },
      { date: 30, isMuted: true },
      { date: 1, isLogo: [<CreditCard key="may1" className="h-3 w-3 text-violet-500" />] },
      { date: 2 },
      { date: 3 },
      { date: 4 },
      { date: 5, indicators: [<span key="may5" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />] },
      { date: 6 },
      { date: 7 },
      { date: 8, isLogo: [<Cloud key="maycloud" className="h-3 w-3 text-sky-500" />] },
      { date: 9 },
      { date: 10 },
      { date: 11 },
      { date: 12 },
      { date: 13, isLogo: [<Shield key="mayshield" className="h-3 w-3 text-blue-600" />] },
      { date: 14 },
      { date: 15 },
      { date: 16 },
      { date: 17 },
      { date: 18 },
      { date: 19, indicators: [<span key="may19" className="h-1.5 w-1.5 rounded-full bg-amber-400" />] },
      { date: 20 },
      { date: 21 },
      { date: 22 },
      { date: 23 },
      { date: 24 },
      { date: 25, isLogo: [<Cloud key="maycloud2" className="h-3 w-3 text-cyan-500" />] },
      { date: 26 },
      { date: 27 },
      { date: 28 },
      { date: 29 },
      { date: 30 },
      { date: 31, indicators: [<span key="may31" className="h-1.5 w-1.5 rounded-full bg-rose-500" />] },
    ] satisfies SubscriptionDay[],
  },
];

export default function ManagementPage() {
  const [command, setCommand] = useState('');
  const [lastCommand, setLastCommand] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [calendarIndex, setCalendarIndex] = useState(0);
  const [actionState, setActionState] = useState<{ status: 'idle' | 'working' | 'done' | 'error'; message: string }>({
    status: 'idle',
    message: '',
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeMonth = SUBSCRIPTION_MONTHS[calendarIndex];

  const updateParsedHistory = (messageIndex: number, updater: (parsed: any) => any) => {
    setHistory((prev) =>
      prev.map((msg, idx) =>
        idx === messageIndex && msg.type === 'ai'
          ? { ...msg, parsed: updater(msg.parsed) }
          : msg
      )
    );
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isLoading]);

  const submitCommand = async (userCmd: string, options?: { preserveInput?: boolean }) => {
    if (!userCmd.trim()) return;

    setLastCommand(userCmd);
    if (!options?.preserveInput) {
      setCommand('');
    }
    setActionState({ status: 'idle', message: '' });
    setHistory(prev => [...prev, { type: 'user', text: userCmd }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: userCmd })
      });
      const data = await res.json();
      
      if (data.success) {
        setHistory(prev => [...prev, { type: 'ai', parsed: data.parsed }]);
      } else {
        setHistory(prev => [...prev, { type: 'system', text: "System failed to parse intent." }]);
      }
    } catch (error) {
      setHistory(prev => [...prev, { type: 'system', text: "Network connection isolated." }]);
    }
    
    setIsLoading(false);
  };

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCommand(command);
  };

  const renderActionPreview = (parsed: any, messageIndex: number) => {
    const renderActionBanner = () => {
      if (actionState.status === 'idle') return null;

      const styles =
        actionState.status === 'error'
          ? 'border-red-100 bg-red-50 text-red-700'
          : actionState.status === 'done'
            ? 'border-green-100 bg-green-50 text-green-700'
            : 'border-blue-100 bg-blue-50 text-accent';

      return (
        <div className={`mb-3 rounded-lg border px-3 py-2 text-xs font-bold ${styles}`}>
          {actionState.message}
        </div>
      );
    };

    if (parsed.intent === 'EMAIL') {
      return (
        <div className="mt-4 bg-white border border-accent/20 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-blue-50 px-4 py-2 border-b border-blue-100 flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent" />
            <span className="text-xs font-bold text-accent uppercase tracking-widest">Email Draft Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <p className="mb-1"><span className="font-bold text-navy">To:</span> {parsed.data.to || 'Unknown'}</p>
            <p className="mb-4"><span className="font-bold text-navy">Subject:</span> {parsed.data.subject || '(No Subject)'}</p>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap font-medium text-slate-700">
              {parsed.data.draft || '...'}
            </div>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Discard</button>
            <button
              onClick={() => executeEmail(parsed)}
              className="text-xs font-bold bg-accent text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90"
            >
              Send Now
            </button>
          </div>
        </div>
      );
    }
    
    if (parsed.intent === 'MEETING') {
      return (
        <div className="mt-4 bg-white border border-green-200 rounded-xl overflow-hidden shadow-sm w-full max-w-sm">
          <div className="bg-green-50 px-4 py-2 border-b border-green-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-success" />
            <span className="text-xs font-bold text-success uppercase tracking-widest">Calendar Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <p className="font-bold text-navy text-base mb-1">{parsed.data.title}</p>
            <p className="text-slate-600 mb-2">{parsed.data.time}</p>
            <span className="px-2 py-1 bg-slate-100 text-[10px] font-bold rounded-md">{parsed.data.duration}</span>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Edit</button>
            <button
              onClick={() => executeMeeting(parsed)}
              className="text-xs font-bold bg-success text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90"
            >
              Confirm Event
            </button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'TASK') {
      const actionLabel =
        parsed.data.operation === 'delete'
          ? 'Delete Task'
          : parsed.data.operation === 'update'
            ? 'Update Task'
            : 'Create Task';
      const similarTasks = Array.isArray(parsed.data.similarTasks) ? parsed.data.similarTasks : [];

      return (
        <div className="mt-4 bg-white border border-orange-200 rounded-xl overflow-hidden shadow-sm w-full max-w-sm">
          <div className="bg-orange-50 px-4 py-2 border-b border-orange-100 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-orange-600" />
            <span className="text-xs font-bold text-orange-600 uppercase tracking-widest">Task Assignment</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <p className="font-bold text-navy mb-2 leading-relaxed">{parsed.data.title || 'Untitled Task'}</p>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-red-50 text-red-700 text-[10px] font-bold rounded-md">Priority: {parsed.data.priority || 'Normal'}</span>
              <span className="px-2 py-1 bg-blue-50 text-accent text-[10px] font-bold rounded-md">{parsed.data.status || parsed.data.assignee || 'Unassigned'}</span>
            </div>
            {similarTasks.length > 0 && parsed.data.operation !== 'create' && (
              <div className="mt-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Select Matching Task</p>
                <div className="space-y-2">
                  {similarTasks.map((task: any) => {
                    const isSelected = parsed.data.selectedTaskId === task.id;
                    return (
                      <button
                        key={task.id}
                        onClick={() =>
                          updateParsedHistory(messageIndex, (currentParsed) => ({
                            ...currentParsed,
                            data: {
                              ...currentParsed.data,
                              selectedTaskId: task.id,
                              selectedTaskTitle: task.title,
                            },
                          }))
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                          isSelected ? 'border-accent bg-blue-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-xs font-bold text-navy">{task.title}</div>
                        <div className="text-[10px] font-medium text-slate-500">
                          {task.status || 'todo'}{task.due_date ? ` • due ${String(task.due_date).slice(0, 10)}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Modify</button>
            <button
              onClick={() => executeTask(parsed)}
              className="text-xs font-bold bg-navy text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90"
            >
              {actionLabel}
            </button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'QUERY') {
      return (
        <div className="mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Data Response</span>
          </div>
          <div className="p-4 text-sm bg-white font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">
            {parsed.data?.response || parsed.data?.text || parsed.data?.answer || parsed.data?.message || "I could not retrieve the required information based on your question."}
          </div>
        </div>
      );
    }
  };

  const executeEmail = async (parsed: any) => {
    if (!parsed.data.to || !String(parsed.data.to).includes('@')) {
      setActionState({
        status: 'error',
        message: 'The command needs a real recipient email address before it can be sent.',
      });
      return;
    }

    setActionState({ status: 'working', message: 'Sending email...' });
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: parsed.data.to,
          subject: parsed.data.subject || 'IdeaForge message',
          body: parsed.data.draft || '',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to send email.');
      setActionState({
        status: 'done',
        message: data.mock ? 'Mock email sent. Connect Google for live delivery.' : 'Email sent successfully.',
      });
    } catch (error: any) {
      setActionState({ status: 'error', message: error.message || 'Failed to send email.' });
    }
  };

  const executeMeeting = async (parsed: any) => {
    setActionState({ status: 'working', message: 'Creating calendar event...' });
    try {
      const startsAt = parsed.data.startsAt || new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const endsAt =
        parsed.data.endsAt || new Date(new Date(startsAt).getTime() + 60 * 60 * 1000).toISOString();

      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: parsed.data.title || 'New Meeting',
          description: parsed.originalCommand || '',
          start: startsAt,
          end: endsAt,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to create event.');
      setActionState({ status: 'done', message: 'Calendar event created successfully.' });
    } catch (error: any) {
      setActionState({ status: 'error', message: error.message || 'Failed to create event.' });
    }
  };

  const executeTask = async (parsed: any) => {
    const operation = parsed.data.operation || 'create';
    const verb =
      operation === 'delete' ? 'Deleting task...' :
      operation === 'update' ? 'Updating task...' :
      'Creating task...';

    setActionState({ status: 'working', message: verb });
    try {
      const body = {
        id: parsed.data.selectedTaskId || null,
        title: parsed.data.title || parsed.originalCommand || 'Untitled Task',
        priority: parsed.data.priority || 'medium',
        dueDate: parsed.data.dueDate || null,
        description: parsed.originalCommand || '',
        status: parsed.data.status || 'todo',
      };

      if (operation !== 'create' && !body.id && Array.isArray(parsed.data.similarTasks) && parsed.data.similarTasks.length > 0) {
        throw new Error('Select the matching task from the suggested list first.');
      }

      const res = await fetch('/api/tasks', {
        method: operation === 'delete' ? 'DELETE' : operation === 'update' ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to create task.');
      setActionState({
        status: 'done',
        message:
          operation === 'delete'
            ? 'Task deleted successfully.'
            : operation === 'update'
              ? 'Task updated successfully.'
              : 'Task created successfully.',
      });
    } catch (error: any) {
      setActionState({
        status: 'error',
        message:
          error.message ||
          (operation === 'delete'
            ? 'Failed to delete task.'
            : operation === 'update'
              ? 'Failed to update task.'
              : 'Failed to create task.'),
      });
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col">
      <div className="shell-card relative overflow-hidden rounded-[32px] px-6 py-8 md:px-8">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.22),transparent_58%)]"></div>
        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] border border-slate-200/70 bg-white/80 shadow-sm">
              <Fingerprint className="h-7 w-7 text-[var(--brand-blue)]" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-blue-50/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                AI operations
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-slate-950">AI Command Centre</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 md:text-base">
                Turn plain-language instructions into email drafts, meetings, task updates, and quick operational lookups.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm">
            {[
              "Draft an email to Sarah about the budget",
              "Schedule a strategy sync tomorrow at 3pm",
              "Create a task to review Q3 analytics",
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={() => setCommand(prompt)}
                className="rounded-full border border-slate-200/80 bg-white/85 px-4 py-2 font-medium text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid flex-1 gap-6 pt-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div 
          ref={scrollRef}
          className="shell-card min-h-[560px] space-y-6 overflow-y-auto rounded-[32px] p-6 pb-8 no-scrollbar"
        >
          {history.length === 0 && (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center text-center text-slate-400">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-[24px] bg-blue-50 text-[var(--brand-blue)]">
                <Bot className="h-8 w-8" />
              </div>
              <p className="text-xl font-semibold text-slate-700">How can I assist you today?</p>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
                Try “Draft an email to Sarah about the budget”, “Schedule a strategy sync tomorrow”, or “Remind me to review Q3 analytics”.
              </p>
            </div>
          )}

          {history.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
              <div className="flex items-start gap-4 max-w-[80%]">
                {msg.type !== 'user' && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100">
                      <Sparkles className="h-4 w-4 text-accent" />
                    </div>
                )}
                
                <div>
                  {msg.type === 'user' && (
                    <div className="inline-block rounded-2xl rounded-tr-sm bg-slate-950 px-5 py-3 text-white shadow-sm">
                      <p className="text-sm font-medium">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'system' && (
                    <div className="rounded-2xl rounded-tl-sm border border-red-100 bg-red-50 px-5 py-3 text-red-700 shadow-sm">
                      <p className="text-sm font-bold">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'ai' && (
                    <div className="space-y-2">
                      <div className="inline-block rounded-2xl rounded-tl-sm border border-slate-100 bg-white/90 px-5 py-3 text-slate-800 shadow-sm">
                        <p className="text-sm font-medium">I have analyzed your request. Here is the generated action:</p>
                      </div>
                      {renderActionPreview(msg.parsed, idx)}
                    </div>
                  )}
                </div>

                {msg.type === 'user' && (
                  <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200">
                    <User className="h-4 w-4 text-slate-500" />
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start animate-in fade-in">
              <div className="flex items-start gap-4 max-w-[80%]">
                <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100">
                  <Sparkles className="h-4 w-4 text-accent" />
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-5 py-4 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <span className="text-sm font-bold text-slate-400">Synthesizing command...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="shell-card rounded-[28px] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Command status</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Retry the latest prompt if parsing or delivery fails.
                </p>
              </div>
              {actionState.status === 'done' && (
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              )}
            </div>
            <div className="mt-5 overflow-hidden">
              {actionState.status === 'working' || actionState.status === 'error' ? (
                <FeedbackAction
                  errorMessage={actionState.message || 'Action failed'}
                  loadingMessage={actionState.message || 'Executing command'}
                  onRetry={() => {
                    if (lastCommand && !isLoading) {
                      void submitCommand(lastCommand, { preserveInput: true });
                    }
                  }}
                />
              ) : (
                <div className={`rounded-[24px] border px-4 py-4 ${
                  actionState.status === 'done'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}>
                  <p className="text-sm font-semibold">
                    {actionState.status === 'done' ? actionState.message : 'No active execution'}
                  </p>
                  <p className="mt-1 text-sm leading-6 opacity-80">
                    {actionState.status === 'done'
                      ? 'The last confirmed action completed successfully.'
                      : 'Send a natural-language instruction to preview and execute an action.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="shell-card rounded-[28px] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Command types</p>
            <div className="mt-4 space-y-3">
              {[
                { icon: Mail, title: "Email drafting", text: "Write and send polished outbound updates fast." },
                { icon: Calendar, title: "Meetings", text: "Schedule events from plain language." },
                { icon: CheckSquare, title: "Task changes", text: "Create, update, and delete work items." },
                { icon: Bot, title: "Quick queries", text: "Get operational answers without context switching." },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-100 bg-white/70 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{item.text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="shell-card rounded-[28px] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Execution model</p>
            <div className="mt-4 space-y-4 text-sm leading-6 text-slate-600">
              <p>1. Interpret intent from your prompt.</p>
              <p>2. Generate a reviewable action preview.</p>
              <p>3. Confirm by executing the matching system action.</p>
            </div>
          </div>

          <div className="shell-card rounded-[28px] p-4">
            <div className="mb-4 px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Ops calendar</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Track recurring workspace tools and billing moments from the command hub.
              </p>
            </div>
            <div className="flex justify-center">
              <SubscriptionCalendar
                month={activeMonth.month}
                year={activeMonth.year}
                days={activeMonth.days}
                monthlyTotal={activeMonth.monthlyTotal}
                subscriptionsCount={activeMonth.subscriptionsCount}
                newCount={activeMonth.newCount}
                onPrevMonth={() => setCalendarIndex((current) => (current === 0 ? SUBSCRIPTION_MONTHS.length - 1 : current - 1))}
                onNextMonth={() => setCalendarIndex((current) => (current + 1) % SUBSCRIPTION_MONTHS.length)}
              />
            </div>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 left-0 right-0 mt-6 bg-gradient-to-t from-background via-background/95 to-transparent pb-4 pt-10">
        <div className="mx-auto max-w-4xl drop-shadow-xl">
          <form onSubmit={handleCommand} className="shell-panel relative flex items-center rounded-[26px] border border-slate-200 px-2 transition-all focus-within:ring-2 focus-within:ring-accent/20">
            <input 
              type="text" 
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              disabled={isLoading}
              placeholder="Command your workspace... e.g. 'Draft an email to Sarah fixing the budget'"
              className="w-full bg-transparent px-4 py-4 text-sm font-medium text-navy outline-none disabled:opacity-50"
            />
            <button 
              type="submit" 
              disabled={isLoading || !command.trim()}
              className="m-1 shrink-0 rounded-[20px] bg-accent p-3 text-white shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:active:scale-100"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="text-center mt-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Powered by Gemini 2.5</p>
          </div>
        </div>
      </div>

    </div>
  );
}
