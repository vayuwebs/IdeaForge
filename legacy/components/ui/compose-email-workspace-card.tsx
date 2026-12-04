"use client";

import { useMemo, useState } from "react";
import { Calendar, Link2, Loader2, Mail, Maximize2, Minus, Paperclip, Smile, Sparkles, UserPlus, X } from "lucide-react";

type ConnectedAccount = {
  id: string;
  email: string;
  displayName?: string | null;
  isPrimary?: boolean | null;
};

export type ComposePerson = {
  id: string;
  name: string;
  email: string;
};

type ComposeEmailWorkspaceCardProps = {
  accounts: ConnectedAccount[];
  people: ComposePerson[];
  selectedRecipients: ComposePerson[];
  subject: string;
  body: string;
  statusMessage?: string | null;
  errorMessage?: string | null;
  isSending: boolean;
  isAiWriting: boolean;
  onRecipientsChange: (value: ComposePerson[]) => void;
  onSubjectChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onClose: () => void;
  onDiscard: () => void;
  onSend: () => void;
  onAiWrite: (prompt: string) => void;
};

function getSenderLabel(accounts: ConnectedAccount[]) {
  const primary = accounts.find((account) => account.isPrimary) || accounts[0];
  if (!primary) {
    return {
      name: "Connected account",
      email: "Connect Google to send email",
    };
  }

  return {
    name: primary.displayName || primary.email.split("@")[0] || "Connected account",
    email: primary.email,
  };
}

function appendText(base: string, addition: string) {
  if (!addition.trim()) return base;
  return `${base}${base.trim() ? " " : ""}${addition}`.trim();
}

const EMOJIS = ["😊", "👍", "🙌", "🔥", "💡", "✅", "🚀", "📈", "🎯", "🤝"];

export default function ComposeEmailWorkspaceCard({
  accounts,
  people,
  selectedRecipients,
  subject,
  body,
  statusMessage,
  errorMessage,
  isSending,
  isAiWriting,
  onRecipientsChange,
  onSubjectChange,
  onBodyChange,
  onClose,
  onDiscard,
  onSend,
  onAiWrite,
}: ComposeEmailWorkspaceCardProps) {
  const [recipientQuery, setRecipientQuery] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [activePopover, setActivePopover] = useState<"people" | "emoji" | "link" | "ai" | null>(null);
  const sender = getSenderLabel(accounts);

  const visiblePeople = useMemo(() => {
    const lowerQuery = recipientQuery.trim().toLowerCase();
    return people.filter((person) => {
      if (selectedRecipients.some((recipient) => recipient.id === person.id)) {
        return false;
      }

      if (!lowerQuery) return true;

      return [person.name, person.email].some((value) => value.toLowerCase().includes(lowerQuery));
    });
  }, [people, recipientQuery, selectedRecipients]);

  const insertLink = () => {
    if (!linkUrl.trim()) return;
    const label = linkLabel.trim() || linkUrl.trim();
    const formattedLink = `${label} (${linkUrl.trim()})`;
    onBodyChange(appendText(body, formattedLink));
    setLinkUrl("");
    setLinkLabel("");
    setActivePopover(null);
  };

  return (
    <div className="sticky top-8">
      <div className="flex max-h-[calc(100vh-5rem)] w-full flex-col overflow-hidden rounded-[2rem] border border-slate-200/80 bg-[#f5f5f7] text-slate-700 shadow-[0_28px_80px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5f5af6] text-white shadow-[0_14px_28px_rgba(95,90,246,0.2)]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#243041]">Compose email</p>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">New message</p>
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
                <span className="truncate font-medium text-slate-700">{sender.name}</span>
                <span className="truncate text-xs text-slate-400">{sender.email}</span>
              </div>
            </div>

            <div className="relative flex items-start border-b border-slate-100 py-2 text-sm">
              <span className="mt-2 w-14 text-slate-400">To</span>
              <div className="flex flex-1 flex-wrap gap-2">
                {selectedRecipients.map((recipient) => (
                  <div key={recipient.id} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
                    <span className="font-medium text-slate-700">{recipient.name}</span>
                    <button
                      type="button"
                      onClick={() => onRecipientsChange(selectedRecipients.filter((item) => item.id !== recipient.id))}
                      className="text-slate-400 transition hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setActivePopover(activePopover === "people" ? null : "people")}
                  className="inline-flex items-center gap-2 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-500 transition hover:border-[#35527d]/40 hover:text-[#35527d]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Select people
                </button>
              </div>
              <div className="mt-2 ml-4 flex items-center gap-3 text-xs font-medium text-slate-400">
                <span>CC</span>
                <span>BCC</span>
              </div>

              {activePopover === "people" && (
                <div className="absolute left-14 top-full z-30 mt-3 w-[320px] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                  <input
                    value={recipientQuery}
                    onChange={(event) => setRecipientQuery(event.target.value)}
                    placeholder="Search people by name or email..."
                    className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#35527d]"
                  />
                  <div className="max-h-56 space-y-1 overflow-y-auto">
                    {visiblePeople.length > 0 ? (
                      visiblePeople.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => {
                            onRecipientsChange([...selectedRecipients, person]);
                            setRecipientQuery("");
                          }}
                          className="flex w-full items-start justify-between rounded-xl px-3 py-2 text-left transition hover:bg-slate-50"
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-700">{person.name}</p>
                            <p className="text-xs text-slate-400">{person.email}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                        No more workspace people to add.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 py-2">
              <span className="w-14 text-sm text-slate-400">Subject</span>
              <input
                title="compose subject"
                type="text"
                value={subject}
                onChange={(event) => onSubjectChange(event.target.value)}
                className="flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none"
                placeholder="Write a subject"
              />
            </div>
          </div>

          <div className="px-5 py-5">
            {(statusMessage || errorMessage) && (
              <div
                className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-medium ${
                  errorMessage ? "border-red-100 bg-red-50 text-red-700" : "border-emerald-100 bg-emerald-50 text-emerald-700"
                }`}
              >
                {errorMessage || statusMessage}
              </div>
            )}

            <textarea
              value={body}
              onChange={(event) => onBodyChange(event.target.value)}
              className="min-h-[340px] w-full resize-none bg-transparent text-sm leading-8 text-slate-700 outline-none"
              placeholder="Write your email..."
            />
          </div>
        </div>

        <div className="relative flex flex-col gap-4 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 text-slate-400">
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === "emoji" ? null : "emoji")}
              className="rounded-lg p-2 transition hover:text-slate-600"
              title="Insert emoji"
            >
              <Smile className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled
              className="rounded-lg p-2 text-slate-300"
              title="Attachments coming soon"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === "link" ? null : "link")}
              className="rounded-lg p-2 transition hover:text-slate-600"
              title="Insert link"
            >
              <Link2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === "ai" ? null : "ai")}
              className="rounded-lg p-2 transition hover:text-[#5f5af6]"
              title="Write with AI"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <div className="mx-2 hidden h-5 w-px bg-slate-200 sm:block" />
            <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Draft saved
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={onSend}
              disabled={isSending || selectedRecipients.length === 0 || !subject.trim() || !body.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              {isSending ? "Sending..." : "Send"}
            </button>
          </div>

          {activePopover === "emoji" && (
            <div className="absolute bottom-full left-6 z-30 mb-3 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Emoji</p>
              <div className="grid grid-cols-5 gap-1">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onBodyChange(appendText(body, emoji));
                      setActivePopover(null);
                    }}
                    className="rounded-lg p-2 text-lg transition hover:bg-slate-50"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activePopover === "link" && (
            <div className="absolute bottom-full left-24 z-30 mb-3 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Insert link</p>
              <div className="space-y-2">
                <input
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#35527d]"
                />
                <input
                  value={linkLabel}
                  onChange={(event) => setLinkLabel(event.target.value)}
                  placeholder="Display text (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#35527d]"
                />
                <button
                  type="button"
                  onClick={insertLink}
                  disabled={!linkUrl.trim()}
                  className="w-full rounded-xl bg-[#35527d] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  Insert link
                </button>
              </div>
            </div>
          )}

          {activePopover === "ai" && (
            <div className="absolute bottom-full left-40 z-30 mb-3 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Write from AI</p>
              <textarea
                value={aiPrompt}
                onChange={(event) => setAiPrompt(event.target.value)}
                placeholder="Tell AI what this email should say..."
                className="min-h-[110px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#35527d]"
              />
              <button
                type="button"
                onClick={() => onAiWrite(aiPrompt)}
                disabled={isAiWriting}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5f5af6] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {isAiWriting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {isAiWriting ? "Writing..." : "Generate email"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
