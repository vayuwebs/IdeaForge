"use client";

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Mail, Calendar, CheckSquare, Loader2, Sparkles, User, Fingerprint, FileText, History, X } from 'lucide-react';
import { getCommandTaskDescription, getCommandTaskTitle } from '@/lib/command-task';

function createThreadId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `thread-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ManagementPage() {
  const [currentThreadId, setCurrentThreadId] = useState(() => createThreadId());
  const [command, setCommand] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [commandHistory, setCommandHistory] = useState<any[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [actionState, setActionState] = useState<{ status: 'idle' | 'working' | 'done' | 'error'; message: string }>({
    status: 'idle',
    message: '',
  });
  const [activeExecution, setActiveExecution] = useState<'email' | 'meeting' | 'task' | 'note' | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadCommandHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/command/history', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setCommandHistory(data.history || []);
      }
    } catch (error) {
      console.error('Failed to load command history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const openHistoryItem = (thread: any) => {
    const restoredHistory = (thread?.items || []).flatMap((item: any) => {
      const parsed = item?.action_detail
        ? {
            ...item.action_detail,
            assistantMessage:
              item.action_detail.assistantMessage ||
              item.action_detail.data?.response ||
              item.action_detail.data?.question ||
              'I restored this command from your history.',
          }
        : {
            intent: item?.action_type || 'CHAT',
            data: {
              response: 'I restored this command from your history.',
            },
            assistantMessage: 'I restored this command from your history.',
            originalCommand: item?.command_text || '',
          };

      return [
        {
          type: 'user',
          text: item?.command_text || '',
        },
        {
          type: 'ai',
          parsed,
        },
      ];
    });

    setActionState({ status: 'idle', message: '' });
    setCurrentThreadId(thread?.id || createThreadId());
    setHistory(restoredHistory);
    setCommand('');
    setHistoryOpen(false);
  };

  const getPendingContext = () => {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const msg = history[i];
      if (msg.type === 'ai' && msg.parsed?.pendingContext) {
        return msg.parsed.pendingContext;
      }
    }
    return null;
  };

  const getActiveActionContext = () => {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const msg = history[i];
      if (msg.type === 'ai' && ['EMAIL', 'MEETING', 'TASK', 'NOTE'].includes(msg.parsed?.intent)) {
        return {
          intent: msg.parsed.intent,
          originalCommand: msg.parsed.originalCommand,
          data: msg.parsed.data,
        };
      }
    }
    return null;
  };

  const getRecentConversation = () => {
    return history
      .slice(-8)
      .map((msg) => {
        if (msg.type === 'user') {
          return { role: 'user', text: msg.text || '' };
        }
        if (msg.type === 'ai') {
          return {
            role: 'assistant',
            text:
              msg.parsed?.assistantMessage ||
              msg.parsed?.data?.response ||
              msg.parsed?.data?.question ||
              '',
          };
        }
        return null;
      })
      .filter(Boolean);
  };

  const pushAssistantFollowUp = (text: string) => {
    setHistory((prev) => [
      ...prev,
      {
        type: 'ai',
        parsed: {
          intent: 'CHAT',
          data: { response: text },
          assistantMessage: text,
          pendingContext: null,
        },
      },
    ]);
  };

  const buildActionFollowUp = (parsed: any, status: 'done' | 'error', detail: string) => {
    if (status === 'error') {
      return detail;
    }

    if (parsed.intent === 'EMAIL') {
      const recipient = parsed.data.selectedRecipientName || parsed.data.to || 'the recipient';
      return `The email is ${detail.toLowerCase()} to ${recipient}. If you want, I can help draft a follow-up or send another message.`;
    }

    if (parsed.intent === 'MEETING') {
      return `The calendar event is ${detail.toLowerCase()}. If you want, I can help you check the schedule or prepare another meeting.`;
    }

    if (parsed.intent === 'TASK') {
      const operation = parsed.data.operation || 'create';
      const title = parsed.data.selectedTaskTitle || parsed.data.title || 'the task';
      if (operation === 'delete') {
        return `${title} has been removed. If you want, I can help clean up related tasks too.`;
      }
      if (operation === 'update') {
        return `${title} has been updated. I can also help move another task or review what is still pending.`;
      }
      return `${title} has been created. If you want, I can create another task or show what is due next.`;
    }

    if (parsed.intent === 'NOTE') {
      const operation = parsed.data.operation || 'create';
      const title = parsed.data.title || 'The note';
      if (operation === 'delete') {
        return `${title} has been deleted. I can help create a replacement note if needed.`;
      }
      if (operation === 'update') {
        return `${title} has been updated. If you want, I can help refine another note or summarize the latest changes.`;
      }
      return `${title} has been saved. If you want, I can create another note or summarize your recent notes.`;
    }

    return detail;
  };

  const updateParsedHistory = (messageIndex: number, updater: (parsed: any) => any) => {
    setHistory((prev) =>
      prev.map((msg, idx) =>
        idx === messageIndex && msg.type === 'ai'
          ? { ...msg, parsed: updater(msg.parsed) }
          : msg
      )
    );
  };

  const formatDateTimeLocal = (value?: string | null) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60 * 1000);
    return local.toISOString().slice(0, 16);
  };

  const toIsoFromDateTimeLocal = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString();
  };

  const formatHistoryTime = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isLoading]);

  useEffect(() => {
    void loadCommandHistory();
  }, []);

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    const userCmd = command;
    setCommand('');
    setActionState({ status: 'idle', message: '' });
    setHistory(prev => [...prev, { type: 'user', text: userCmd }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: userCmd,
          pendingContext: getPendingContext(),
          activeActionContext: getActiveActionContext(),
          recentConversation: getRecentConversation(),
          threadId: currentThreadId,
        })
      });
      const data = await res.json();
      
      if (data.success) {
        setHistory(prev => [...prev, { type: 'ai', parsed: data.parsed }]);
        void loadCommandHistory();
      } else {
        setHistory(prev => [...prev, { type: 'system', text: "System failed to parse intent." }]);
      }
    } catch (error) {
      setHistory(prev => [...prev, { type: 'system', text: "Network connection isolated." }]);
    }
    
    setIsLoading(false);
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

    if (parsed.intent === 'CHAT' || parsed.intent === 'CLARIFY') {
      return (
        <div className="mt-1 bg-white border border-slate-200 rounded-2xl rounded-tl-sm shadow-sm px-5 py-4 max-w-md">
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            {parsed.intent === 'CLARIFY'
              ? parsed.data?.question || 'Could you clarify one detail for me?'
              : parsed.data?.response || 'Hello! How can I help you today?'}
          </p>
        </div>
      );
    }

    if (parsed.intent === 'EMAIL') {
      const isExecutingEmail = activeExecution === 'email';
      const similarRecipients = Array.isArray(parsed.data.similarRecipients) ? parsed.data.similarRecipients : [];

      return (
        <div className="mt-4 bg-white border border-accent/20 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-blue-50 px-4 py-2 border-b border-blue-100 flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent" />
            <span className="text-xs font-bold text-accent uppercase tracking-widest">Email Draft Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <label className="block mb-3">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">To</span>
              <input
                value={parsed.data.to || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      to: e.target.value,
                      selectedRecipientEmail: e.target.value,
                    },
                  }))
                }
                placeholder="recipient@example.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-accent"
              />
            </label>
            <label className="block mb-4">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Subject</span>
              <input
                value={parsed.data.subject || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      subject: e.target.value,
                    },
                  }))
                }
                placeholder="Email subject"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-accent"
              />
            </label>
            {similarRecipients.length > 0 && !String(parsed.data.to || '').includes('@') && (
              <div className="mb-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Select Recipient</p>
                <div className="space-y-2">
                  {similarRecipients.map((recipient: any) => {
                    const isSelected = parsed.data.selectedRecipientId === recipient.id;
                    return (
                      <button
                        key={recipient.id}
                        onClick={() =>
                          updateParsedHistory(messageIndex, (currentParsed) => ({
                            ...currentParsed,
                            data: {
                              ...currentParsed.data,
                              selectedRecipientId: recipient.id,
                              selectedRecipientName: recipient.full_name,
                              selectedRecipientEmail: recipient.email,
                              to: recipient.email,
                            },
                          }))
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                          isSelected ? 'border-accent bg-blue-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-xs font-bold text-navy">{recipient.full_name}</div>
                        <div className="text-[10px] font-medium text-slate-500">
                          {recipient.role || 'No role'}{recipient.department ? ` • ${recipient.department}` : ''}{recipient.email ? ` • ${recipient.email}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Body</span>
              <textarea
                value={parsed.data.draft || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      draft: e.target.value,
                    },
                  }))
                }
                rows={8}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-accent"
              />
            </label>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button
              onClick={() => executeEmail(parsed)}
              disabled={isExecutingEmail}
              className="inline-flex items-center gap-2 text-xs font-bold bg-accent text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExecutingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {isExecutingEmail ? 'Sending...' : 'Send Now'}
            </button>
          </div>
        </div>
      );
    }
    
    if (parsed.intent === 'MEETING') {
      const isExecutingMeeting = activeExecution === 'meeting';
      return (
        <div className="mt-4 bg-white border border-green-200 rounded-xl overflow-hidden shadow-sm w-full max-w-sm">
          <div className="bg-green-50 px-4 py-2 border-b border-green-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-success" />
            <span className="text-xs font-bold text-success uppercase tracking-widest">Calendar Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <label className="block mb-3">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Title</span>
              <input
                value={parsed.data.title || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      title: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-success"
              />
            </label>
            <div className="grid grid-cols-1 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Start</span>
                <input
                  type="datetime-local"
                  value={formatDateTimeLocal(parsed.data.startsAt)}
                  onChange={(e) =>
                    updateParsedHistory(messageIndex, (currentParsed) => ({
                      ...currentParsed,
                      data: {
                        ...currentParsed.data,
                        startsAt: toIsoFromDateTimeLocal(e.target.value),
                        time: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-success"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">End</span>
                <input
                  type="datetime-local"
                  value={formatDateTimeLocal(parsed.data.endsAt)}
                  onChange={(e) =>
                    updateParsedHistory(messageIndex, (currentParsed) => {
                      const startsAt = currentParsed.data?.startsAt;
                      const endsAt = toIsoFromDateTimeLocal(e.target.value);
                      const durationLabel =
                        startsAt && endsAt
                          ? `${Math.max(30, Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000))} mins`
                          : currentParsed.data?.duration;

                      return {
                        ...currentParsed,
                        data: {
                          ...currentParsed.data,
                          endsAt,
                          duration: durationLabel,
                        },
                      };
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-success"
                />
              </label>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="px-2 py-1 bg-slate-100 text-[10px] font-bold rounded-md">{parsed.data.duration}</span>
            </div>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button
              onClick={() => executeMeeting(parsed)}
              disabled={isExecutingMeeting}
              className="inline-flex items-center gap-2 text-xs font-bold bg-success text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExecutingMeeting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {isExecutingMeeting ? 'Creating...' : 'Confirm Event'}
            </button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'TASK') {
      const isExecutingTask = activeExecution === 'task';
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
            <label className="mb-3 block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Title</span>
              <input
                value={parsed.data.title || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      title: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-orange-500"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Priority</span>
                <select
                  value={parsed.data.priority || 'Medium'}
                  onChange={(e) =>
                    updateParsedHistory(messageIndex, (currentParsed) => ({
                      ...currentParsed,
                      data: {
                        ...currentParsed.data,
                        priority: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-orange-500"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Status</span>
                <select
                  value={parsed.data.status || 'todo'}
                  onChange={(e) =>
                    updateParsedHistory(messageIndex, (currentParsed) => ({
                      ...currentParsed,
                      data: {
                        ...currentParsed.data,
                        status: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-orange-500"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">In Review</option>
                  <option value="done">Done</option>
                </select>
              </label>
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Due</span>
              <input
                type="datetime-local"
                value={formatDateTimeLocal(parsed.data.dueDate)}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      dueDate: e.target.value ? toIsoFromDateTimeLocal(e.target.value) : null,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-orange-500"
              />
            </label>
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
            <button
              onClick={() => executeTask(parsed)}
              disabled={isExecutingTask}
              className="inline-flex items-center gap-2 text-xs font-bold bg-navy text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExecutingTask ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {isExecutingTask ? 'Working...' : actionLabel}
            </button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'NOTE') {
      const isExecutingNote = activeExecution === 'note';
      const actionLabel =
        parsed.data.operation === 'delete'
          ? 'Delete Note'
          : parsed.data.operation === 'update'
            ? 'Update Note'
            : 'Save Note';
      const similarNotes = Array.isArray(parsed.data.similarNotes) ? parsed.data.similarNotes : [];

      return (
        <div className="mt-4 bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-indigo-50 px-4 py-2 border-b border-indigo-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">Note Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            {renderActionBanner()}
            <label className="mb-3 block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Title</span>
              <input
                value={parsed.data.title || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      title: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-indigo-500"
              />
            </label>
            <label className="mb-3 block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Category</span>
              <input
                value={parsed.data.category || 'General'}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      category: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-slate-400">Content</span>
              <textarea
                value={parsed.data.content || ''}
                onChange={(e) =>
                  updateParsedHistory(messageIndex, (currentParsed) => ({
                    ...currentParsed,
                    data: {
                      ...currentParsed.data,
                      content: e.target.value,
                    },
                  }))
                }
                rows={8}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
              />
            </label>
            {similarNotes.length > 0 && parsed.data.operation !== 'create' && (
              <div className="mt-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Select Matching Note</p>
                <div className="space-y-2">
                  {similarNotes.map((note: any) => {
                    const isSelected = parsed.data.selectedNoteId === note.id;
                    return (
                      <button
                        key={note.id}
                        onClick={() =>
                          updateParsedHistory(messageIndex, (currentParsed) => ({
                            ...currentParsed,
                            data: {
                              ...currentParsed.data,
                              selectedNoteId: note.id,
                              selectedNoteTitle: note.title,
                              title: currentParsed.data.operation === 'delete' ? currentParsed.data.title : (currentParsed.data.title || note.title),
                              content:
                                currentParsed.data.operation === 'delete'
                                  ? currentParsed.data.content
                                  : currentParsed.data.content || note.content,
                              category: currentParsed.data.category || note.category || 'General',
                            },
                          }))
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                          isSelected ? 'border-accent bg-blue-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-xs font-bold text-navy">{note.title}</div>
                        <div className="text-[10px] font-medium text-slate-500">
                          {note.category || 'General'}
                          {note.content ? ` • ${String(note.content).slice(0, 60)}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button
              onClick={() => executeNote(parsed)}
              disabled={isExecutingNote}
              className="inline-flex items-center gap-2 text-xs font-bold bg-indigo-600 text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExecutingNote ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {isExecutingNote ? 'Working...' : actionLabel}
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
    const resolvedRecipient = parsed.data.selectedRecipientEmail || parsed.data.to;
    if (!resolvedRecipient || !String(resolvedRecipient).includes('@')) {
      setActionState({
        status: 'error',
        message: Array.isArray(parsed.data.similarRecipients) && parsed.data.similarRecipients.length > 0
          ? 'Select the matching recipient from the suggested list first.'
          : 'The command needs a real recipient email address before it can be sent.',
      });
      return;
    }

    setActionState({ status: 'working', message: 'Sending email...' });
    setActiveExecution('email');
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: resolvedRecipient,
          subject: parsed.data.subject || 'IdeaForge message',
          body: parsed.data.draft || '',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to send email.');
      const successMessage = data.mock ? 'Mock email sent. Connect Google for live delivery.' : 'Email sent successfully.';
      setActionState({
        status: 'done',
        message: successMessage,
      });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'done', successMessage));
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to send email.';
      setActionState({ status: 'error', message: errorMessage });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'error', errorMessage));
    } finally {
      setActiveExecution(null);
    }
  };

  const executeMeeting = async (parsed: any) => {
    setActionState({ status: 'working', message: 'Creating calendar event...' });
    setActiveExecution('meeting');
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
      const successMessage = 'Calendar event created successfully.';
      setActionState({ status: 'done', message: successMessage });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'done', successMessage));
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to create event.';
      setActionState({ status: 'error', message: errorMessage });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'error', errorMessage));
    } finally {
      setActiveExecution(null);
    }
  };

  const executeTask = async (parsed: any) => {
    const operation = parsed.data.operation || 'create';
    const verb =
      operation === 'delete' ? 'Deleting task...' :
      operation === 'update' ? 'Updating task...' :
      'Creating task...';

    setActionState({ status: 'working', message: verb });
    setActiveExecution('task');
    try {
      const normalizedTitle = getCommandTaskTitle(parsed);
      const body = {
        id: parsed.data.selectedTaskId || null,
        title: normalizedTitle,
        priority: parsed.data.priority || 'medium',
        dueDate: parsed.data.dueDate || null,
        description: getCommandTaskDescription(parsed, normalizedTitle),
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
      const successMessage =
        operation === 'delete'
          ? 'Task deleted successfully.'
          : operation === 'update'
            ? 'Task updated successfully.'
            : 'Task created successfully.';
      setActionState({
        status: 'done',
        message: successMessage,
      });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'done', successMessage));
    } catch (error: any) {
      const errorMessage =
        error.message ||
        (operation === 'delete'
          ? 'Failed to delete task.'
          : operation === 'update'
            ? 'Failed to update task.'
            : 'Failed to create task.');
      setActionState({
        status: 'error',
        message: errorMessage,
      });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'error', errorMessage));
    } finally {
      setActiveExecution(null);
    }
  };

  const executeNote = async (parsed: any) => {
    const operation = parsed.data.operation || 'create';
    setActionState({
      status: 'working',
      message: operation === 'delete' ? 'Deleting note...' : 'Saving note...',
    });
    setActiveExecution('note');

    try {
      const selectedNoteId = parsed.data.selectedNoteId || null;

      if (operation !== 'create' && !selectedNoteId && Array.isArray(parsed.data.similarNotes) && parsed.data.similarNotes.length > 0) {
        throw new Error('Select the matching note from the suggested list first.');
      }

      const requestBody = {
        title: parsed.data.title || 'Quick Note',
        content: parsed.data.content || '',
        category: parsed.data.category || 'General',
      };

      const endpoint =
        operation === 'update' && selectedNoteId
          ? `/api/notes/${selectedNoteId}`
          : operation === 'delete' && selectedNoteId
            ? `/api/notes/${selectedNoteId}`
            : '/api/notes';

      const method =
        operation === 'delete'
          ? 'DELETE'
          : operation === 'update'
            ? 'PATCH'
            : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to save note.');
      }
      const successMessage =
        operation === 'delete'
          ? 'Note deleted successfully.'
          : operation === 'update'
            ? 'Note updated successfully.'
            : 'Note saved successfully.';

      setActionState({
        status: 'done',
        message: successMessage,
      });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'done', successMessage));
    } catch (error: any) {
      const errorMessage =
        error.message ||
        (operation === 'delete'
          ? 'Failed to delete note.'
          : operation === 'update'
            ? 'Failed to update note.'
            : 'Failed to save note.');
      setActionState({
        status: 'error',
        message: errorMessage,
      });
      pushAssistantFollowUp(buildActionFollowUp(parsed, 'error', errorMessage));
    } finally {
      setActiveExecution(null);
    }
  };

  const startNewChat = () => {
    setCurrentThreadId(createThreadId());
    setHistory([]);
    setCommand('');
    setActionState({ status: 'idle', message: '' });
    setHistoryOpen(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center">
      
      {/* Dynamic Header */}
      <div className="relative w-full shrink-0 overflow-hidden bg-[#e8eff3] px-8 py-8">
        <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-white/70 to-transparent"></div>
        <div className="max-w-4xl mx-auto relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#455f87] to-[#39537a] text-white shadow-[0_20px_45px_rgba(69,95,135,0.16)]">
              <Fingerprint className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[#2a3439]">AI Command Centre</h1>
              <p className="mt-1 text-sm font-medium text-[#566166]">Unified natural language execution across your workspace.</p>
            </div>
          </div>
          <button
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition hover:bg-[#f0f4f7]"
          >
            <History className="h-4 w-4" />
            History
          </button>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="w-full max-w-4xl flex-1 flex flex-col p-8 pb-32">
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto space-y-6 pb-6 no-scrollbar"
        >
          {history.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-slate-400 opacity-70">
              <Bot className="w-16 h-16 mb-4" />
              <p className="text-lg font-semibold text-slate-500">How can I assist you today?</p>
              <p className="text-sm mt-2 max-w-md text-center">Try "Draft an email to Sarah about the budget", "Schedule a strategy sync tomorrow", or "Remind me to review Q3 analytics".</p>
            </div>
          )}

          {history.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
              <div className="flex items-start gap-4 max-w-[80%]">
                {msg.type !== 'user' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                    <Sparkles className="w-4 h-4 text-accent" />
                  </div>
                )}
                
                <div>
                  {msg.type === 'user' && (
                    <div className="inline-block rounded-2xl rounded-tr-sm bg-[#455f87] px-5 py-3 text-white shadow-[0_16px_36px_rgba(69,95,135,0.14)]">
                      <p className="text-sm font-medium">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'system' && (
                    <div className="bg-red-50 text-red-700 px-5 py-3 rounded-2xl rounded-tl-sm shadow-sm border border-red-100">
                      <p className="text-sm font-bold">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'ai' && (
                    <div className="space-y-2">
                      {msg.parsed?.intent !== 'CHAT' && msg.parsed?.assistantMessage && (
                        <div className="inline-block max-w-xl rounded-2xl rounded-tl-sm bg-white px-5 py-3 text-slate-800 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
                          <p className="text-sm font-medium leading-relaxed">{msg.parsed.assistantMessage}</p>
                        </div>
                      )}
                      {renderActionPreview(msg.parsed, idx)}
                    </div>
                  )}
                </div>

                {msg.type === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4 text-slate-500" />
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start animate-in fade-in">
              <div className="flex items-start gap-4 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                  <Sparkles className="w-4 h-4 text-accent" />
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-4 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span className="text-sm font-bold text-slate-400">Synthesizing command...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input Anchored Bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background to-transparent p-8 pt-0 lg:left-[248px]">
        <div className="max-w-4xl mx-auto drop-shadow-xl">
          <form onSubmit={handleCommand} className="relative flex items-center rounded-[1.5rem] bg-white px-2 shadow-[0_20px_60px_rgba(42,52,57,0.06)] ring-1 ring-[rgba(169,180,185,0.12)] transition-all focus-within:ring-2 focus-within:ring-[#455f87]/15">
            <input 
              type="text" 
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              disabled={isLoading}
              placeholder="Command your workspace... e.g. 'Draft an email to Sarah fixing the budget'"
              className="w-full px-4 py-4 text-sm outline-none bg-transparent font-medium disabled:opacity-50 text-navy"
            />
            <button 
              type="submit" 
              disabled={isLoading || !command.trim()}
              className="m-1 inline-flex shrink-0 items-center justify-center rounded-xl bg-[#455f87] p-3 text-white shadow-sm transition-all hover:bg-[#39537a] active:scale-95 disabled:opacity-50 disabled:active:scale-100"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
          <div className="text-center mt-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Powered by Gemini 2.5</p>
          </div>
        </div>
      </div>

      {historyOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-[rgba(42,52,57,0.08)] backdrop-blur-[1px]">
          <div className="h-full w-full max-w-md border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-extrabold text-navy">Command History</h2>
                <p className="text-xs font-medium text-slate-500">Recent assistant activity across this workspace.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={startNewChat}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-navy transition hover:bg-slate-50"
                >
                  New Chat
                </button>
                <button
                  onClick={() => setHistoryOpen(false)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="h-[calc(100%-73px)] overflow-y-auto px-5 py-4">
              {historyLoading ? (
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  Loading history...
                </div>
              ) : commandHistory.length === 0 ? (
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-5 text-sm font-medium text-slate-500">
                  No command history yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {commandHistory.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => openHistoryItem(item)}
                      className="w-full rounded-2xl border border-slate-100 bg-white px-4 py-4 text-left shadow-sm transition hover:border-accent/30 hover:bg-blue-50/40"
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                          {item.latestActionType || 'Chat'}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {formatHistoryTime(item.latestCreatedAt)}
                        </span>
                      </div>
                      <p className="text-sm font-bold leading-relaxed text-navy">
                        {item.latestCommandText || 'Untitled command'}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-slate-400">
                        {(item.items || []).length} message{(item.items || []).length === 1 ? '' : 's'}
                      </p>
                      {item.latestAssistantMessage && (
                        <p className="mt-2 line-clamp-3 text-xs font-medium leading-relaxed text-slate-500">
                          {item.latestAssistantMessage}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
