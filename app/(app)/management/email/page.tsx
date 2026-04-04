"use client";

import { useEffect, useState, Suspense } from 'react';
import { Plus, Search, Inbox, Sparkles, Send, Loader2, UserCircle, FileText, CheckSquare } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

type EmailMessage = {
  id: string;
  snippet?: string;
  subject?: string;
  from?: string;
  date?: string;
};

type ConnectedAccount = {
  id: string;
  email: string;
  displayName?: string | null;
  isPrimary?: boolean | null;
};

type SuggestedAction = {
  type: 'task' | 'note';
  title: string;
  content: string;
  priority?: 'High' | 'Medium' | 'Low';
  category?: string;
};

function EmailContent() {
  const searchParams = useSearchParams();

  const [loadingInbox, setLoadingInbox] = useState(true);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [ownerName, setOwnerName] = useState('your');
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [summaryText, setSummaryText] = useState('');
  const [suggestedActions, setSuggestedActions] = useState<SuggestedAction[]>([]);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [executingActionTitle, setExecutingActionTitle] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const syncedFromQuery = searchParams?.get('synced') === 'true';
  const activeEmailData = emails.find((email) => email.id === activeEmail) || null;
  const isSynced = accounts.length > 0 || syncedFromQuery;

  useEffect(() => {
    let cancelled = false;

    async function loadInbox() {
      setLoadingInbox(true);
      setErrorMessage(null);
      try {
        const res = await fetch('/api/email/messages', { cache: 'no-store' });
        const data = await res.json();

        if (!cancelled) {
          if (data.success) {
            setEmails(data.emails || []);
            setAccounts(data.accounts || []);
            setOwnerName(data.ownerName || 'your');
          } else {
            setErrorMessage(data.error || 'Failed to load email inbox.');
          }
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage('Failed to load email inbox.');
        }
      } finally {
        if (!cancelled) {
          setLoadingInbox(false);
        }
      }
    }

    loadInbox();
    return () => {
      cancelled = true;
    };
  }, [syncedFromQuery]);

  const handleConnect = () => {
    window.location.href = '/login';
  };

  const getEmailPayload = (email: EmailMessage) => ({
    from: email.from || '',
    subject: email.subject || '',
    snippet: email.snippet || '',
    date: email.date || '',
  });

  const handleSelectEmail = (email: EmailMessage) => {
    setActiveEmail(email.id);
    setSummaryText('');
    setSuggestedActions([]);
    setDraftText('');
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleAiDraft = async (email: EmailMessage) => {
    handleSelectEmail(email);
    setIsDrafting(true);
    setDraftText("");
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/email/draft-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: getEmailPayload(email),
          instruction: 'Draft a concise, context-aware reply to this specific email. Acknowledge the sender and respond directly to the request or update in the message.',
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate draft.');
      }
      setDraftText(data.draft || "Failed to generate draft.");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Error generating draft.');
      setDraftText("Error generating draft.");
    }
    setIsDrafting(false);
  };

  const handleSummarizeEmail = async (email: EmailMessage) => {
    handleSelectEmail(email);
    setIsSummarizing(true);
    setSummaryText('');
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/email/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'summary',
          email: getEmailPayload(email),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to summarize email.');
      }
      setSummaryText(data.text || '');
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to summarize email.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSuggestActions = async (email: EmailMessage) => {
    handleSelectEmail(email);
    setIsSuggesting(true);
    setSuggestedActions([]);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/email/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'actions',
          email: getEmailPayload(email),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to suggest actions.');
      }
      setSuggestedActions(Array.isArray(data.actions) ? data.actions : []);
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to suggest actions.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const executeSuggestedAction = async (action: SuggestedAction) => {
    setExecutingActionTitle(action.title);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      if (action.type === 'task') {
        const res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: action.title,
            description: action.content,
            priority: action.priority || 'Medium',
            status: 'todo',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create task.');
        }
        setStatusMessage(`Task created: ${action.title}`);
      } else {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: action.title,
            content: action.content,
            category: action.category || 'Email',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to save note.');
        }
        setStatusMessage(`Note saved: ${action.title}`);
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to execute action.');
    } finally {
      setExecutingActionTitle(null);
    }
  };

  const handleSendReply = async () => {
    if (!activeEmailData || !draftText.trim()) return;

    setIsSending(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: activeEmailData.from || 'recipient@example.com',
          subject: activeEmailData.subject || 'IdeaForge reply',
          body: draftText,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to send email.');
      }
      setStatusMessage(data.mock ? 'Mock reply sent successfully.' : 'Reply sent successfully.');
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to send email.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-slate-900 flex flex-col md:flex-row">
      <div className="w-full md:w-72 bg-white border-r border-slate-200 h-screen sticky top-0 px-4 py-6 hidden md:flex flex-col">
        <button className="w-full bg-accent text-white font-medium rounded-lg py-2.5 flex items-center justify-center gap-2 mb-8 shadow-sm hover:opacity-90 transition-all">
          <Plus className="w-4 h-4" /> Compose
        </button>
        
        <div className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-widest px-2">Folders</div>
        <div className="space-y-1 mb-8">
          <div className="flex items-center justify-between text-navy font-bold bg-blue-50 px-3 py-2.5 rounded-lg border border-blue-100">
            <span className="flex items-center gap-2"><Inbox className="w-4 h-4" /> Inbox</span>
            <span className="bg-accent text-white text-[10px] px-2 py-0.5 rounded-md">2</span>
          </div>
        </div>

        <div className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-widest px-2">Connected Accounts</div>
        <div className="space-y-2 flex-1">
          {accounts.length > 0 ? (
            accounts.map((account) => (
              <div key={account.id} className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-navy bg-slate-50 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success"></div>
                {account.email}
              </div>
            ))
          ) : (
            <div className="px-3 py-3 border border-dashed border-slate-300 rounded-lg text-center">
              <p className="text-xs text-slate-500 mb-2">
                {loadingInbox ? 'Checking connection...' : 'No accounts connected'}
              </p>
            </div>
          )}
          
          <button 
            onClick={handleConnect}
            className="w-full text-xs font-bold text-accent px-3 py-2 border border-accent/20 bg-accent/5 hover:bg-accent/10 rounded-lg flex items-center justify-center gap-1 transition-colors mt-2"
          >
            <Plus className="w-3 h-3" /> Refresh Google Login
          </button>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="px-8 py-6 flex justify-between items-center border-b border-slate-100 bg-white z-10 shrink-0">
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Inbox</h1>
          <div className="relative w-72 text-slate-400">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" />
            <input className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none text-navy" placeholder="Search emails or labels..." />
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Recent Emails</div>
            {loadingInbox && (
              <div className="bg-white rounded-xl border border-slate-100 p-8 flex items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                Loading inbox...
              </div>
            )}

            {!loadingInbox && errorMessage && (
              <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-4 text-sm font-medium">
                {errorMessage}
              </div>
            )}

            {!loadingInbox && !errorMessage && emails.map((email) => (
              <div key={email.id} className={`bg-white rounded-xl shadow-sm border overflow-hidden transition-colors group ${activeEmail === email.id ? 'border-accent/50' : 'border-slate-100 hover:border-accent/40'}`}>
                <div
                  onClick={() => handleSelectEmail(email)}
                  className="p-5 flex gap-4 items-start relative cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-accent flex items-center justify-center font-bold text-sm shrink-0">
                    <UserCircle className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="font-bold text-navy">{email.from || 'Unknown sender'}</span>
                      <span className="text-xs font-bold text-slate-400">{email.date || ''}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-800 mb-1.5">{email.subject || '(No subject)'}</div>
                    <div className="text-xs text-slate-500 leading-relaxed max-w-[90%]">{email.snippet || 'No preview available.'}</div>
                  </div>
                </div>
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
                  <button 
                    onClick={() => handleSummarizeEmail(email)}
                    disabled={isSummarizing}
                    className="text-xs font-bold text-slate-500 flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Summarize
                  </button>
                  <button 
                    onClick={() => handleSuggestActions(email)}
                    disabled={isSuggesting}
                    className="text-xs font-bold text-slate-500 flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Suggest Actions
                  </button>
                  <button 
                    onClick={() => handleAiDraft(email)}
                    disabled={isDrafting}
                    className="text-xs font-bold text-accent flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Auto-Draft Reply
                  </button>
                </div>
              </div>
            ))}

            {!loadingInbox && !errorMessage && emails.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-100 p-8 text-center text-slate-500 font-medium">
                {isSynced ? 'No recent emails found.' : 'Connect Google to load your inbox.'}
              </div>
            )}
          </div>

          <div>
            {activeEmail && (
              <div className="bg-white rounded-xl shadow-lg border border-accent/20 overflow-hidden sticky top-8 animate-in slide-in-from-bottom-4">
                <div className="bg-navy px-5 py-3 flex items-center gap-2 text-white">
                  <Sparkles className="w-4 h-4 text-blue-300" />
                  <span className="text-sm font-bold tracking-widest uppercase">Email Intelligence</span>
                </div>
                <div className="p-5">
                  {activeEmailData && (
                    <div className="mb-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Selected Email</div>
                      <div className="text-sm font-bold text-navy">{activeEmailData.subject || '(No subject)'}</div>
                      <div className="text-xs text-slate-500 mt-1">{activeEmailData.from || 'Unknown sender'}{activeEmailData.date ? ` • ${activeEmailData.date}` : ''}</div>
                      <p className="text-sm text-slate-600 leading-relaxed mt-3">{activeEmailData.snippet || 'No preview available.'}</p>
                    </div>
                  )}

                  {isDrafting ? (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                      <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent" />
                      <p className="text-sm font-medium">Channeling {ownerName}&apos;s executive tone...</p>
                    </div>
                  ) : (
                    <div>
                      {statusMessage && (
                        <div className="mb-4 rounded-lg border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                          {statusMessage}
                        </div>
                      )}
                      {errorMessage && (
                        <div className="mb-4 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                          {errorMessage}
                        </div>
                      )}
                      <div className="mb-5">
                        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">AI Summary</div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 min-h-[90px]">
                          {isSummarizing ? (
                            <div className="flex items-center gap-2 text-slate-500">
                              <Loader2 className="w-4 h-4 animate-spin text-accent" />
                              Summarizing email...
                            </div>
                          ) : (
                            summaryText || 'Generate a summary to capture the likely ask, update, or decision point.'
                          )}
                        </div>
                      </div>

                      <div className="mb-5">
                        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Suggested Actions</div>
                        <div className="space-y-3">
                          {isSuggesting ? (
                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500 flex items-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin text-accent" />
                              Suggesting next actions...
                            </div>
                          ) : suggestedActions.length > 0 ? (
                            suggestedActions.map((action) => (
                              <div key={`${action.type}-${action.title}`} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                                <div className="flex items-center justify-between gap-4">
                                  <div>
                                    <div className="text-sm font-bold text-navy">{action.title}</div>
                                    <div className="text-xs text-slate-500 mt-1 uppercase tracking-widest">{action.type === 'task' ? 'Task' : 'Note'}</div>
                                  </div>
                                  <button
                                    onClick={() => executeSuggestedAction(action)}
                                    disabled={executingActionTitle === action.title}
                                    className="shrink-0 px-3 py-2 rounded-lg bg-navy text-white text-xs font-bold hover:opacity-90 disabled:opacity-50"
                                  >
                                    {executingActionTitle === action.title ? 'Working...' : action.type === 'task' ? 'Create Task' : 'Save Note'}
                                  </button>
                                </div>
                                <p className="text-sm text-slate-600 leading-relaxed mt-3">{action.content}</p>
                              </div>
                            ))
                          ) : (
                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700">
                              Generate suggested actions to turn this email into useful follow-up work.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">AI Reply Draft</div>
                      <textarea 
                        className="w-full min-h-[150px] p-4 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-none"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                      />
                      <div className="mt-4 flex justify-end gap-3">
                        <button
                          onClick={() => {
                            setDraftText('');
                            setStatusMessage(null);
                            setErrorMessage(null);
                          }}
                          className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-navy transition-colors"
                        >
                          Discard
                        </button>
                        <button
                          onClick={handleSendReply}
                          disabled={isSending || !draftText.trim()}
                          className="px-6 py-2 bg-accent text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
                        >
                          {isSending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />} Send Reply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EmailPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EmailContent />
    </Suspense>
  )
}
