"use client";

import { Loader2 } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ComponentProps, MouseEvent, Suspense, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useGlobalActionLock } from '@/components/ui/action-lock-provider';

type SubmitButtonProps = Omit<ComponentProps<'button'>, 'children' | 'type'> & {
  label: string;
  pendingLabel?: string;
};

function SubmitButtonInner({
  label,
  pendingLabel,
  className,
  disabled = false,
  onClick,
  ...buttonProps
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { startAction, finishAction } = useGlobalActionLock();
  const previousPendingRef = useRef(false);
  const releaseTimeoutRef = useRef<number | null>(null);
  const pressedRef = useRef(false);
  const [latched, setLatched] = useState(false);
  const locationKey = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ''}`;
  const isLoading = pending || latched;

  useEffect(() => {
    if (releaseTimeoutRef.current) {
      window.clearTimeout(releaseTimeoutRef.current);
      releaseTimeoutRef.current = null;
    }

    if (!previousPendingRef.current && pending) {
      setLatched(true);
      startAction(pendingLabel || `${label}...`);
    }

    if (previousPendingRef.current && !pending && latched) {
      releaseTimeoutRef.current = window.setTimeout(() => {
        setLatched(false);
        finishAction();
        releaseTimeoutRef.current = null;
      }, 8000);
    } else if (previousPendingRef.current && !pending) {
      finishAction();
    }

    previousPendingRef.current = pending;
    pressedRef.current = false;
  }, [finishAction, label, latched, pending, pendingLabel, startAction]);

  useEffect(() => {
    if (latched) {
      setLatched(false);
      finishAction();
    }

    if (releaseTimeoutRef.current) {
      window.clearTimeout(releaseTimeoutRef.current);
      releaseTimeoutRef.current = null;
    }
  }, [finishAction, locationKey, latched]);

  useEffect(() => {
    return () => {
      if (releaseTimeoutRef.current) {
        window.clearTimeout(releaseTimeoutRef.current);
      }

      if (previousPendingRef.current || latched) {
        finishAction();
      }
    };
  }, [finishAction, latched]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    pressedRef.current = true;
    onClick?.(event);
  };

  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      className={className}
      onClick={handleClick}
      {...buttonProps}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {pendingLabel || label}
        </>
      ) : (
        label
      )}
    </button>
  );
}

export default function SubmitButton(props: SubmitButtonProps) {
  const { label, pendingLabel: _pendingLabel, className, disabled = false, ...buttonProps } = props;

  return (
    <Suspense
      fallback={
        <button
          type="submit"
          disabled={disabled}
          className={className}
          {...buttonProps}
        >
          {label}
        </button>
      }
    >
      <SubmitButtonInner {...props} />
    </Suspense>
  );
}
