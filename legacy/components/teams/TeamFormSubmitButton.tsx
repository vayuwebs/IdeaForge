'use client';

import { Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

type TeamFormSubmitButtonProps = {
  label: string;
  pendingLabel?: string;
  variant?: 'primary' | 'danger';
  fullWidthMobile?: boolean;
  className?: string;
};

export function TeamFormSubmitButton({
  label,
  pendingLabel,
  variant = 'primary',
  fullWidthMobile = true,
  className = '',
}: TeamFormSubmitButtonProps) {
  const { pending } = useFormStatus();

  const widthClass = fullWidthMobile ? 'w-full sm:w-auto' : 'w-auto';
  const variantClass =
    variant === 'danger'
      ? pending
        ? 'border border-red-200 bg-red-50 text-red-400 shadow-[0_10px_24px_rgba(159,64,61,0.12)]'
        : 'border border-red-100 bg-white text-red-600 hover:-translate-y-0.5 hover:bg-red-50 hover:shadow-[0_14px_30px_rgba(159,64,61,0.1)] active:scale-[0.97]'
      : pending
        ? 'bg-[#5d7498] text-white shadow-[0_10px_24px_rgba(69,95,135,0.22)]'
        : 'bg-[#455f87] text-white hover:-translate-y-0.5 hover:bg-[#39537a] hover:shadow-[0_14px_30px_rgba(69,95,135,0.18)] active:scale-[0.97]';

  return (
    <button
      type="submit"
      disabled={pending}
      className={`${widthClass} inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${pending ? 'scale-[0.98] cursor-not-allowed' : ''} ${variantClass} ${className}`.trim()}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? pendingLabel || label : label}
    </button>
  );
}
