"use client";

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

type ActionLockContextValue = {
  isLocked: boolean;
  lockMessage: string;
  startAction: (message?: string) => void;
  finishAction: () => void;
  runWithActionLock: <T>(message: string, action: () => Promise<T>) => Promise<T>;
};

const ActionLockContext = createContext<ActionLockContextValue | null>(null);

export function ActionLockProvider({ children }: { children: React.ReactNode }) {
  const [lockCount, setLockCount] = useState(0);
  const [lockMessage, setLockMessage] = useState('Processing...');

  const startAction = useCallback((message?: string) => {
    if (message) {
      setLockMessage(message);
    }
    setLockCount((current) => current + 1);
  }, []);

  const finishAction = useCallback(() => {
    setLockCount((current) => Math.max(0, current - 1));
  }, []);

  const runWithActionLock = useCallback(
    async <T,>(message: string, action: () => Promise<T>) => {
      startAction(message);
      try {
        return await action();
      } finally {
        finishAction();
      }
    },
    [finishAction, startAction]
  );

  const value = useMemo(
    () => ({
      isLocked: lockCount > 0,
      lockMessage,
      startAction,
      finishAction,
      runWithActionLock,
    }),
    [finishAction, lockCount, lockMessage, runWithActionLock, startAction]
  );

  return (
    <ActionLockContext.Provider value={value}>
      {children}
      {lockCount > 0 && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-white/45 backdrop-blur-[1.5px]">
          <div className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-[0_18px_60px_rgba(15,23,42,0.12)]">
            <Loader2 className="h-4 w-4 animate-spin text-[#455f87]" />
            {lockMessage}
          </div>
        </div>
      )}
    </ActionLockContext.Provider>
  );
}

export function useGlobalActionLock() {
  const context = useContext(ActionLockContext);
  if (!context) {
    throw new Error('useGlobalActionLock must be used within ActionLockProvider.');
  }

  return context;
}
