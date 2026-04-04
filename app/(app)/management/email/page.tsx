"use client";

import { useEffect, useState, Suspense } from 'react';
import { Plus, Search, Inbox, Sparkles, Loader2, UserCircle, FileText, CheckSquare } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import ComposeEmailReferenceCard from '@/components/ui/compose-email-reference-card';
import ComposeEmailWorkspaceCard, { ComposePerson } from '@/components/ui/compose-email-workspace-card';
import { useGlobalActionLock } from '@/components/ui/action-lock-provider';
import { getReturnToPath } from '@/lib/return-to';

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
  const router = useRouter();
  const searchParams = useSearchParams();
  const { runWithActionLock } = useGlobalActionLock();

  const [loadingInbox, setLoadingInbox] = useState(true);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [replySubject, setReplySubject] = useState("");
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [people, setPeople] = useState<ComposePerson[]>([]);
  const [ownerName, setOwnerName] = useState('your');
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeRecipients, setComposeRecipients] = useState<ComposePerson[]>([]);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [isComposeSending, setIsComposeSending] = useState(false);
  const [isComposeAiWriting, setIsComposeAiWriting] = useState(false);
  const [composeStatusMessage, setComposeStatusMessage] = useState<string | null>(null);
  const [composeErrorMessage, setComposeErrorMessage] = useState<string | null>(null);
  const [summaryText, setSummaryText] = useState('');
  const [suggestedActions, setSuggestedActions] = useState<SuggestedAction[]>([]);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [executingActionTitle, setExecutingActionTitle] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const syncedFromQuery = searchParams?.get('synced') === 'true';
  const returnToPath = getReturnToPath(searchParams?.get('returnTo'), '/management/email');
  const activeEmailData = emails.find((email) => email.id === activeEmail) || null;
  const isSynced = accounts.length > 0 || syncedFromQuery;

  const closeReplyWorkspace = () => {
    setActiveEmail(null);
    setDraftText('');
    setReplySubject('');
    setSummaryText('');
    setSuggestedActions([]);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const closeComposeWorkspace = () => {
    setComposeOpen(false);
    setComposeRecipients([]);
    setComposeSubject('');
    setComposeBody('');
    setComposeStatusMessage(null);
    setComposeErrorMessage(null);
  };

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
            setPeople(data.people || []);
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

  useEffect(() => {
    if (searchParams?.get('compose') === 'true') {
      setActiveEmail(null);
      setComposeOpen(true);
      setComposeStatusMessage(null);
      setComposeErrorMessage(null);
    }
  }, [searchParams]);

  const handleConnect = () => {
    window.location.href = '/login';
  };

  const refreshInboxSilently = async () => {
    try {
      const res = await fetch('/api/email/messages', { cache: 'no-store' });
      const data = await res.json();
      if (!data.success) {
        return;
      }

      setEmails(data.emails || []);
      setAccounts(data.accounts || []);
      setPeople(data.people || []);
      setOwnerName(data.ownerName || 'your');
    } catch (error) {
      // Keep the current view stable if the silent refresh fails.
    }
  };

  const getEmailPayload = (email: EmailMessage) => ({
    from: email.from || '',
    subject: email.subject || '',
    snippet: email.snippet || '',
    date: email.date || '',
  });

  const handleSelectEmail = (email: EmailMessage) => {
    setComposeOpen(false);
    setActiveEmail(email.id);
    setSummaryText('');
    setSuggestedActions([]);
    setDraftText('');
    setReplySubject(email.subject ? (/^re:/i.test(email.subject) ? email.subject : `Re: ${email.subject}`) : 'Quick reply');
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const openCompose = () => {
    setActiveEmail(null);
    setComposeOpen(true);
    setComposeRecipients([]);
    setComposeSubject('');
    setComposeBody('');
    setComposeStatusMessage(null);
    setComposeErrorMessage(null);
  };

  const handleAiDraft = async (email: EmailMessage) => {
    handleSelectEmail(email);
    setIsDrafting(true);
    setDraftText("");
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await runWithActionLock('Generating draft...', async () => {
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
        setReplySubject(email.subject ? (/^re:/i.test(email.subject) ? email.subject : `Re: ${email.subject}`) : 'Quick reply');
      });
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
      await runWithActionLock('Summarizing email...', async () => {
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
      });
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
      await runWithActionLock('Generating actions...', async () => {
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
      });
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
      await runWithActionLock(
        action.type === 'task' ? 'Creating task...' : 'Saving note...',
        async () => {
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
            router.push('/management/tasks');
            router.refresh();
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
            router.push('/management/notes');
            router.refresh();
          }
        }
      );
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
      await runWithActionLock('Sending reply...', async () => {
        const res = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: activeEmailData.from || 'recipient@example.com',
            subject: replySubject || activeEmailData.subject || 'IdeaForge reply',
            body: draftText,
          }),
        });
        const data = await res.json();
        if (!data.success) {
          throw new Error(data.error || 'Failed to send email.');
        }
        if (returnToPath !== '/management/email') {
          router.replace(returnToPath);
          return;
        }

        await refreshInboxSilently();
        closeReplyWorkspace();
      });
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to send email.');
    } finally {
      setIsSending(false);
    }
  };

  const handleComposeAiWrite = async (prompt: string) => {
    setIsComposeAiWriting(true);
    setComposeStatusMessage(null);
    setComposeErrorMessage(null);
    try {
      await runWithActionLock('Writing email...', async () => {
        const res = await fetch('/api/email/compose-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: composeSubject,
            body: composeBody,
            prompt,
            recipients: composeRecipients,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to generate email draft.');
        }
        setComposeBody(data.draft || '');
      });
    } catch (error: any) {
      setComposeErrorMessage(error.message || 'Failed to generate email draft.');
    } finally {
      setIsComposeAiWriting(false);
    }
  };

  const handleSendCompose = async () => {
    if (composeRecipients.length === 0 || !composeSubject.trim() || !composeBody.trim()) return;

    setIsComposeSending(true);
    setComposeStatusMessage(null);
    setComposeErrorMessage(null);
    try {
      await runWithActionLock('Sending email...', async () => {
        const res = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: composeRecipients.map((recipient) => recipient.email).join(', '),
            subject: composeSubject,
            body: composeBody,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to send email.');
        }
        if (returnToPath !== '/management/email') {
          router.replace(returnToPath);
          return;
        }

        await refreshInboxSilently();
        closeComposeWorkspace();
      });
    } catch (error: any) {
      setComposeErrorMessage(error.message || 'Failed to send email.');
    } finally {
      setIsComposeSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-slate-900 flex flex-col md:flex-row">
        <div className="w-full md:w-72 bg-white border-r border-slate-200 h-screen sticky top-0 px-4 py-6 hidden md:flex flex-col">
        <button
          onClick={openCompose}
          className="w-full bg-accent text-white font-medium rounded-lg py-2.5 flex items-center justify-center gap-2 mb-8 shadow-sm hover:opacity-90 transition-all"
        >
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
                  {(() => {
                    const isCurrentEmail = activeEmail === email.id;
                    return (
                      <>
                  <button 
                    onClick={() => handleSummarizeEmail(email)}
                    disabled={isSummarizing}
                    className="text-xs font-bold text-slate-500 flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    {isSummarizing && isCurrentEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    {isSummarizing && isCurrentEmail ? 'Summarizing...' : 'Summarize'}
                  </button>
                  <button 
                    onClick={() => handleSuggestActions(email)}
                    disabled={isSuggesting}
                    className="text-xs font-bold text-slate-500 flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    {isSuggesting && isCurrentEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckSquare className="w-3.5 h-3.5" />}
                    {isSuggesting && isCurrentEmail ? 'Thinking...' : 'Suggest Actions'}
                  </button>
                  <button 
                    onClick={() => handleAiDraft(email)}
                    disabled={isDrafting}
                    className="text-xs font-bold text-accent flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    {isDrafting && isCurrentEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {isDrafting && isCurrentEmail ? 'Drafting...' : 'Auto-Draft Reply'}
                  </button>
                      </>
                    );
                  })()}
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
            {composeOpen && (
              <ComposeEmailWorkspaceCard
                accounts={accounts}
                people={people}
                selectedRecipients={composeRecipients}
                subject={composeSubject}
                body={composeBody}
                statusMessage={composeStatusMessage}
                errorMessage={composeErrorMessage}
                isSending={isComposeSending}
                isAiWriting={isComposeAiWriting}
                onRecipientsChange={setComposeRecipients}
                onSubjectChange={setComposeSubject}
                onBodyChange={setComposeBody}
                onClose={() => {
                  closeComposeWorkspace();
                }}
                onDiscard={() => {
                  setComposeRecipients([]);
                  setComposeSubject('');
                  setComposeBody('');
                  setComposeStatusMessage(null);
                  setComposeErrorMessage(null);
                }}
                onSend={handleSendCompose}
                onAiWrite={handleComposeAiWrite}
              />
            )}

            {!composeOpen && activeEmail && (
              activeEmailData && (
                <ComposeEmailReferenceCard
                  activeEmail={activeEmailData}
                  accounts={accounts}
                  ownerName={ownerName}
                  draftText={draftText}
                  replySubject={replySubject}
                  summaryText={summaryText}
                  suggestedActions={suggestedActions}
                  statusMessage={statusMessage}
                  errorMessage={errorMessage}
                  isDrafting={isDrafting}
                  isSummarizing={isSummarizing}
                  isSuggesting={isSuggesting}
                  isSending={isSending}
                  executingActionTitle={executingActionTitle}
                  onDraftChange={setDraftText}
                  onSubjectChange={setReplySubject}
                  onClose={() => {
                    closeReplyWorkspace();
                  }}
                  onDiscard={() => {
                    setDraftText('');
                    setStatusMessage(null);
                    setErrorMessage(null);
                  }}
                  onRedraft={() => handleAiDraft(activeEmailData)}
                  onSummarize={() => handleSummarizeEmail(activeEmailData)}
                  onSuggestActions={() => handleSuggestActions(activeEmailData)}
                  onSend={handleSendReply}
                  onExecuteSuggestedAction={executeSuggestedAction}
                />
              )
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
