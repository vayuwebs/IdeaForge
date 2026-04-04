"use client";

import { Link2, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

export default function NotesSyncButton({ connected }: { connected: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);

  const connectGoogleKeep = () => {
    window.location.href = '/api/auth/google?next=/management/notes';
  };

  const syncNotes = async () => {
    setError(null);
    setMessage(null);
    setDebugInfo(null);

    try {
      const response = await fetch('/api/notes/sync', { method: 'POST' });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to sync Google Keep notes.');
      }

      setMessage(
        data.synced
          ? `Google Keep synced. Imported ${data.imported} and updated ${data.updated} notes.`
          : data.message || 'Google Keep is not connected yet.'
      );

      startTransition(() => {
        router.refresh();
      });
    } catch (syncError: any) {
      setError(syncError.message || 'Failed to sync Google Keep notes.');
    }
  };

  const debugKeepConnection = async () => {
    setError(null);
    setMessage(null);
    try {
      const response = await fetch('/api/notes/sync/debug', { cache: 'no-store' });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to inspect Google Keep connection.');
      }

      const inspectionText = (data.inspections || [])
        .map((inspection: any) => {
          const scopes = Array.isArray(inspection.scopes) && inspection.scopes.length > 0
            ? inspection.scopes.join(', ')
            : 'none';
          return `${inspection.source}: keep=${inspection.hasKeepScope ? 'yes' : 'no'}; scopes=${scopes}${inspection.error ? `; error=${inspection.error}` : ''}`;
        })
        .join(' | ');

      setDebugInfo(
        `selected=${data.selectedSource || 'none'}; storedAccount=${data.account?.email || 'none'}; ` +
        `storedAccess=${data.account?.hasAccessToken ? 'yes' : 'no'}; storedRefresh=${data.account?.hasRefreshToken ? 'yes' : 'no'}; ` +
        `sessionAccess=${data.session?.hasAccessToken ? 'yes' : 'no'}; sessionRefresh=${data.session?.hasRefreshToken ? 'yes' : 'no'}; ` +
        `${inspectionText}`
      );
    } catch (debugError: any) {
      setError(debugError.message || 'Failed to inspect Google Keep connection.');
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      {connected ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void syncNotes()}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isPending ? 'animate-spin' : ''}`} />
            {isPending ? 'Syncing Keep...' : 'Sync Google Keep'}
          </button>
          <button
            type="button"
            onClick={connectGoogleKeep}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]"
          >
            <Link2 className="h-4 w-4" />
            Reconnect Keep
          </button>
          <button
            type="button"
            onClick={() => void debugKeepConnection()}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]"
          >
            Debug Keep
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={connectGoogleKeep}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]"
        >
          <Link2 className="h-4 w-4" />
          Connect Google Keep
        </button>
      )}

      {message && (
        <p className="text-right text-xs font-medium text-[#566166]">{message}</p>
      )}

      {error && (
        <p className="text-right text-xs font-medium text-red-600">{error}</p>
      )}

      {debugInfo && (
        <p className="max-w-[48rem] text-right text-[11px] leading-5 text-[#566166]">{debugInfo}</p>
      )}
    </div>
  );
}
