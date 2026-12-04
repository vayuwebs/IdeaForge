import { MessageSquare } from 'lucide-react';
import { sendTeamMessage } from '@/app/(app)/management/teams/actions';
import { TeamChatSubmitButton } from '@/components/teams/TeamChatSubmitButton';

type TeamChatMessage = {
  id: string;
  user_id: string;
  body: string;
  created_at: string | null;
  authorName: string;
};

function formatChatTimestamp(value?: string | null) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getInitials(value: string) {
  const initials = value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return initials || 'IF';
}

export function TeamChatPanel({
  selectedTeam,
  messages,
  currentUserId,
  canView,
  canSend,
  isConfigured,
  loadError,
}: {
  selectedTeam: { id: string; name: string } | null;
  messages: TeamChatMessage[];
  currentUserId: string;
  canView: boolean;
  canSend: boolean;
  isConfigured: boolean;
  loadError: string | null;
}) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-[#eef3f8] p-3 text-[#455f87]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-navy">Internal Team Chat</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              {selectedTeam
                ? `Share updates, blockers, and quick decisions with ${selectedTeam.name}.`
                : 'Select a team to open its internal discussion thread.'}
            </p>
          </div>
        </div>
        {selectedTeam && (
          <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-[#455f87]">
            {messages.length} messages
          </span>
        )}
      </div>

      {!selectedTeam ? (
        <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
          Pick a team from the left to start using team chat.
        </div>
      ) : !canView ? (
        <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
          Chat is only available to members of this team, its managers, and workspace admins.
        </div>
      ) : !isConfigured ? (
        <div className="mt-6 rounded-[1.5rem] border border-amber-100 bg-amber-50 px-4 py-6 text-sm text-amber-800">
          Run the latest SQL from <code>supabase_role_based_setup.sql</code> to create the <code>team_messages</code> table, then refresh this page.
        </div>
      ) : (
        <>
          <div className="mt-6 max-h-[420px] space-y-4 overflow-y-auto rounded-[1.5rem] bg-slate-50 p-4">
            {messages.length === 0 ? (
              <div className="rounded-[1.25rem] border border-dashed border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
                No messages yet. Start the conversation for {selectedTeam.name}.
              </div>
            ) : (
              messages.map((message) => {
                const isCurrentUser = message.user_id === currentUserId;

                return (
                  <div key={message.id} className={`flex gap-3 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                    {!isCurrentUser && (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#455f87] ring-1 ring-slate-200">
                        {getInitials(message.authorName)}
                      </div>
                    )}
                    <div className={`max-w-[85%] rounded-[1.25rem] border px-4 py-3 shadow-sm ${isCurrentUser ? 'border-[#455f87]/10 bg-[#455f87] text-white' : 'border-white bg-white text-navy'}`}>
                      <div className="flex items-center justify-between gap-3">
                        <p className={`text-xs font-bold uppercase tracking-[0.2em] ${isCurrentUser ? 'text-white/80' : 'text-slate-400'}`}>
                          {isCurrentUser ? 'You' : message.authorName}
                        </p>
                        <span className={`text-xs ${isCurrentUser ? 'text-white/75' : 'text-slate-400'}`}>
                          {formatChatTimestamp(message.created_at)}
                        </span>
                      </div>
                      <p className={`mt-2 whitespace-pre-wrap break-words text-sm leading-6 ${isCurrentUser ? 'text-white' : 'text-slate-700'}`}>
                        {message.body}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {loadError && (
            <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {loadError}
            </div>
          )}

          {canSend ? (
            <form action={sendTeamMessage} className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
              <input type="hidden" name="teamId" value={selectedTeam.id} />
              <label className="mb-2 block text-sm font-medium text-[#2a3439]">Send message</label>
              <textarea
                name="message"
                rows={4}
                maxLength={1500}
                className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                placeholder={`Share an update with ${selectedTeam.name}...`}
              />
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">Messages stay attached to this team thread for internal coordination.</p>
                <TeamChatSubmitButton />
              </div>
            </form>
          ) : (
            <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
              You can read this thread, but only active members, managers, and admins can post messages.
            </div>
          )}
        </>
      )}
    </div>
  );
}
