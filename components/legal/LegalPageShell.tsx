"use client";

import Link from 'next/link';
import { ArrowLeft, Lightbulb } from 'lucide-react';
import type { ReactNode } from 'react';

export default function LegalPageShell({
  eyebrow,
  title,
  summary,
  effectiveDate,
  children,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  effectiveDate: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f6f3ee] text-[#243041]">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(78,104,148,0.14),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(174,197,206,0.22),transparent_28%),linear-gradient(180deg,#fbfaf7_0%,#f3efe7_100%)]" />
        <div className="absolute right-[-6rem] top-[6rem] h-[20rem] w-[20rem] rounded-full bg-[#d7deec]/45 blur-3xl" />
        <div className="absolute left-[-8rem] bottom-[5rem] h-[22rem] w-[22rem] rounded-full bg-[#dbe6e8]/50 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-6 py-8 md:px-10 md:py-12">
        <div className="flex items-center justify-between gap-4 rounded-[1.75rem] border border-[#243041]/6 bg-white/80 px-5 py-4 shadow-[0_18px_40px_rgba(36,48,65,0.05)] backdrop-blur-xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#edf2f7] px-4 py-2 text-sm font-medium text-[#35527d] transition hover:bg-[#e3ebf2]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#26466f] text-white shadow-[0_18px_35px_rgba(38,70,111,0.18)]">
              <Lightbulb size={18} />
            </div>
            <div className="text-right">
              <p className="text-base font-semibold tracking-[-0.04em] text-[#243041]">IdeaForge</p>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#6b7280]">Legal</p>
            </div>
          </div>
        </div>

        <section className="mt-10 rounded-[2.5rem] border border-[#243041]/6 bg-white/86 px-6 py-10 shadow-[0_30px_80px_rgba(36,48,65,0.08)] md:px-10 md:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">{eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.06em] text-[#243041] md:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-[#667085] md:text-lg">
            {summary}
          </p>
          <div className="mt-6 inline-flex rounded-full border border-[#243041]/8 bg-[#f8fafc] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#5d6e8b]">
            Effective Date: {effectiveDate}
          </div>
        </section>

        <section className="mt-8 space-y-6">{children}</section>
      </div>
    </div>
  );
}
