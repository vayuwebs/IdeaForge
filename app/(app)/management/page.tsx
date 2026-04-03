"use client";

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Mail, Calendar, CheckSquare, Loader2, Sparkles, User, Fingerprint } from 'lucide-react';

export default function ManagementPage() {
  const [command, setCommand] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [actionState, setActionState] = useState<{ status: 'idle' | 'working' | 'done' | 'error'; message: string }>({
    status: 'idle',
    message: '',
  });
  const scrollRef = useRef<HTMLDivElement>(null);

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
    <div className="min-h-screen bg-bg flex flex-col items-center">
      
      {/* Dynamic Header */}
      <div className="w-full bg-navy text-white px-8 py-8 shadow-md relative overflow-hidden shrink-0">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-accent/30 to-transparent"></div>
        <div className="max-w-4xl mx-auto relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-xl border border-white/20 flex items-center justify-center">
            <Fingerprint className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI Command Centre</h1>
            <p className="text-sm font-medium text-blue-200 mt-1">Unified natural language execution across systems.</p>
          </div>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="w-full max-w-4xl flex-1 flex flex-col p-8 pb-32">
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto space-y-6 pb-6 no-scrollbar"
        >
          {history.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
              <Bot className="w-16 h-16 mb-4" />
              <p className="font-bold text-lg text-slate-500">How can I assist you today?</p>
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
                    <div className="bg-navy text-white px-5 py-3 rounded-2xl rounded-tr-sm shadow-sm inline-block">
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
                      <div className="bg-white text-slate-800 px-5 py-3 rounded-2xl rounded-tl-sm shadow-sm inline-block border border-slate-100">
                        <p className="text-sm font-medium">I have analyzed your request. Here is the generated action:</p>
                      </div>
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
                <div className="bg-white px-5 py-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span className="text-sm font-bold text-slate-400">Synthesizing command...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input Anchored Bottom */}
      <div className="fixed bottom-0 left-0 lg:left-[240px] right-0 p-8 pt-0 bg-gradient-to-t from-bg via-bg to-transparent">
        <div className="max-w-4xl mx-auto drop-shadow-xl">
          <form onSubmit={handleCommand} className="relative bg-white rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-accent/20 transition-all flex items-center px-2">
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
              className="p-3 bg-accent text-white rounded-xl shadow-sm hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 shrink-0 m-1"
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
