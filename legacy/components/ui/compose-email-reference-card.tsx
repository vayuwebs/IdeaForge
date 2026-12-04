"use client";

import { Mail, Minus, Maximize2, X, Sparkles, FileText, CheckSquare, Calendar, Send, Loader2, Trash2, UserCircle2, PenSquare } from "lucide-react";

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
  type: "task" | "note";
  title: string;
  content: string;
  priority?: "High" | "Medium" | "Low";
  category?: string;
};

type ComposeEmailReferenceCardProps = {
  activeEmail: EmailMessage;
  accounts: ConnectedAccount[];
  ownerName: string;
  draftText: string;
  replySubject: string;
  summaryText: string;
  suggestedActions: SuggestedAction[];
  statusMessage?: string | null;
  errorMessage?: string | null;
  isDrafting: boolean;
  isSummarizing: boolean;
  isSuggesting: boolean;
  isSending: boolean;
  executingActionTitle?: string | null;
  onDraftChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
  onClose: () => void;
  onDiscard: () => void;
  onRedraft: () => void;
  onSummarize: () => void;
  onSuggestActions: () => void;
  onSend: () => void;
  onExecuteSuggestedAction: (action: SuggestedAction) => void;
};

function getSenderLabel(accounts: ConnectedAccount[]) {
  const primary = accounts.find((account) => account.isPrimary) || accounts[0];
  if (!primary) {
    return {
      name: "Connected account",
      email: "Connect Google to send replies",
    };
  }

  return {
    name: primary.displayName || primary.email.split("@")[0] || "Connected account",
    email: primary.email,
  };
}

function getReplySubject(subject?: string) {
  if (!subject) return "Quick reply";
  return /^re:/i.test(subject) ? subject : `Re: ${subject}`;
}

export default function ComposeEmailReferenceCard({
  activeEmail,
  accounts,
  ownerName,
  draftText,
  replySubject,
  summaryText,
  suggestedActions,
  statusMessage,
  errorMessage,
  isDrafting,
  isSummarizing,
  isSuggesting,
  isSending,
  executingActionTitle,
  onDraftChange,
  onSubjectChange,
  onClose,
  onDiscard,
  onRedraft,
  onSummarize,
  onSuggestActions,
  onSend,
  onExecuteSuggestedAction,
}: ComposeEmailReferenceCardProps) {
  const sender = getSenderLabel(accounts);
  const recipientName = activeEmail.from || "Unknown sender";
  const resolvedSubject = replySubject || getReplySubject(activeEmail.subject);

  return (
    <div className="sticky top-8">
      <div className="flex max-h-[calc(100vh-5rem)] w-full flex-col overflow-hidden rounded-[2rem] border border-slate-200/80 bg-[#f5f5f7] text-slate-700 shadow-[0_28px_80px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#35527d] text-white shadow-[0_14px_28px_rgba(53,82,125,0.2)]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#243041]">Compose reply</p>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Email draft</p>
            </div>
          </div>
          <div className="flex items-center gap-0.5 text-slate-400">
            <button type="button" className="rounded-lg p-2 transition hover:text-slate-600">
              <Minus className="h-4 w-4" />
            </button>
            <button type="button" className="hidden rounded-lg p-2 transition hover:text-slate-600 sm:block">
              <Maximize2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-2 transition hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mx-3 mb-3 flex-1 overflow-y-auto rounded-[1.75rem] border border-slate-200 bg-white">
          <div className="space-y-2 border-b border-slate-100 px-5 py-5">
            <div className="flex items-center text-sm">
              <span className="w-14 text-slate-400">From</span>
              <div className="flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <UserCircle2 className="h-4 w-4" />
                </div>
                <span className="truncate font-medium text-slate-700">{sender.name}</span>
                <span className="truncate text-xs text-slate-400">{sender.email}</span>
              </div>
            </div>

            <div className="flex items-start border-b border-slate-100 py-2 text-sm">
              <span className="mt-2 w-14 text-slate-400">To</span>
              <div className="flex flex-1 flex-wrap gap-2">
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#e8eef6] text-[#35527d]">
                    <UserCircle2 className="h-4 w-4" />
                  </div>
                  <span className="font-medium text-slate-700">{recipientName}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 py-2">
              <span className="w-14 text-sm text-slate-400">Subject</span>
              <input
                title="reply subject"
                type="text"
                value={resolvedSubject}
                onChange={(event) => onSubjectChange(event.target.value)}
                className="flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none"
              />
            </div>
          </div>

          <div className="px-5 py-5">
            {(statusMessage || errorMessage) && (
              <div
                className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-medium ${
                  errorMessage
                    ? "border-red-100 bg-red-50 text-red-700"
                    : "border-emerald-100 bg-emerald-50 text-emerald-700"
                }`}
              >
                {errorMessage || statusMessage}
              </div>
            )}

            <div className="mb-4 rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-[#35527d]" />
                AI context
              </div>
              <p className="text-sm leading-6 text-slate-600">
                {isDrafting
                  ? `Channeling ${ownerName}'s executive tone for this reply...`
                  : summaryText || "Generate a summary to see the likely ask, update, or decision point before replying."}
              </p>
            </div>

            <textarea
              value={draftText}
              onChange={(event) => onDraftChange(event.target.value)}
              className="min-h-[220px] w-full resize-none bg-transparent text-sm leading-7 text-slate-700 outline-none"
              placeholder="Your reply draft will appear here..."
            />

            <div className="mt-6 border-t border-slate-100 pt-4">
              <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Actionable follow-up
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {suggestedActions.length > 0 ? (
                  suggestedActions.map((action) => (
                    <div
                      key={`${action.type}-${action.title}`}
                      className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-[#35527d]/25"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#243041]">{action.title}</p>
                          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                            {action.type === "task" ? "Task" : "Note"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onExecuteSuggestedAction(action)}
                          disabled={executingActionTitle === action.title}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#edf2f7] px-3 py-1.5 text-[11px] font-semibold text-[#35527d] transition hover:bg-[#e2e9f2] disabled:opacity-60"
                        >
                          {executingActionTitle === action.title ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          {executingActionTitle === action.title ? "Working..." : action.type === "task" ? "Create" : "Save"}
                        </button>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-slate-600">{action.content}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 sm:col-span-2">
                    Suggested actions will appear here after you run the AI assistant.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 text-slate-400">
            <button
              type="button"
              onClick={onSummarize}
              className="rounded-lg p-2 transition hover:text-slate-600"
              title="Summarize email"
            >
              {isSummarizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onSuggestActions}
              className="rounded-lg p-2 transition hover:text-slate-600"
              title="Suggest actions"
            >
              {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckSquare className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onRedraft}
              className="rounded-lg p-2 transition hover:text-[#35527d]"
              title="Generate AI draft"
            >
              {isDrafting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </button>
            <div className="mx-2 hidden h-5 w-px bg-slate-200 sm:block" />
            <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Reply ready
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <Trash2 className="h-4 w-4" />
              Discard
            </button>
            <button
              type="button"
              onClick={onSend}
              disabled={isSending || !draftText.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isSending ? "Sending..." : "Send Reply"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
