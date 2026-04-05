'use client';

import { Loader2, Send } from 'lucide-react';
import { useFormStatus } from 'react-dom';

export function TeamChatSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`group inline-flex min-w-[128px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 ${
        pending
          ? 'scale-[0.98] cursor-not-allowed bg-[#5d7498] shadow-[0_10px_24px_rgba(69,95,135,0.22)]'
          : 'bg-[#455f87] hover:-translate-y-0.5 hover:bg-[#39537a] hover:shadow-[0_14px_30px_rgba(69,95,135,0.18)] active:scale-[0.97]'
      }`}
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Sending...
        </>
      ) : (
        <>
          <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          Send
        </>
      )}
    </button>
  );
}
