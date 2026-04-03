"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Box,
  Calendar,
  CheckCircle2,
  Lightbulb,
  Rocket,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export default function DashboardPage() {
  const [briefing, setBriefing] = useState<React.ReactNode | null>(null);
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('profiles').select('full_name').eq('id', user.id).single().then(({ data }) => {
          const name = data?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'there';
          setUserName(name.split(' ')[0]);
        });
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBriefing(
        <>
          You have <span className="text-blue-300 font-bold underline underline-offset-4 decoration-2">3 meetings today</span>, your AWS storage invoice of <span className="text-red-300 font-bold">$450.00</span> was completed, and <span className="text-green-300 font-bold">Drone Food Delivery</span> just received a 79/100 viability score.
        </>
      );
    }, 2000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="mx-auto min-h-screen max-w-7xl pb-24 text-slate-900 md:pb-12">
      <div className="px-1 py-2 md:px-2 md:py-4">
        <section className="shell-card mb-8 rounded-[32px] p-6 md:p-8">
          <h2 className="text-3xl font-extrabold text-navy tracking-tight">Good morning{userName ? `, ${userName}` : ''} 👋</h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">Here&apos;s your operating snapshot for today, aligned with the work, risk, and momentum across the workspace.</p>
        </section>

        <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="shell-card rounded-[28px] p-5">
            <div className="flex justify-between items-start mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Ideas Evaluated</p>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Lightbulb className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-4xl font-semibold tracking-[-0.06em] text-slate-950">12</h3>
                <p className="mt-3 flex items-center gap-1 text-sm font-medium text-emerald-700">
                  <TrendingUp className="h-4 w-4" /> +14% vs last week
                </p>
              </div>
            </div>
          </div>

          <div className="shell-card rounded-[28px] p-5">
            <div className="flex justify-between items-start mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Tasks Due Today</p>
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-rose-600 px-2 text-xs font-semibold text-white">5</span>
            </div>
            <div className="flex items-end justify-between">
              <h3 className="text-4xl font-semibold tracking-[-0.06em] text-slate-950">05</h3>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-sm font-medium text-rose-700">Next: Project Alpha Review (14:00)</p>
          </div>

          <div className="shell-card rounded-[28px] p-5">
            <div className="flex justify-between items-start mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Meetings Today</p>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-4xl font-semibold tracking-[-0.06em] text-slate-950">02</h3>
                <p className="mt-3 text-sm font-medium text-blue-700">Next: 11:30 AM</p>
              </div>
            </div>
          </div>

          <div className="shell-card rounded-[28px] p-5">
            <div className="flex justify-between items-start mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Health Score</p>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-4xl font-semibold tracking-[-0.06em] text-slate-950">78<span className="text-xl font-medium text-slate-400">/100</span></h3>
              <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Good</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            <section className="shell-card overflow-hidden rounded-[32px]">
              <div className="flex items-center justify-between border-b border-slate-100/80 px-6 py-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Recent Evaluations</p>
                  <h4 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">Pipeline moving right now</h4>
                </div>
                <Link href="/ideas" className="text-sm font-semibold text-blue-700 transition hover:text-blue-900">View all</Link>
              </div>
              <div className="divide-y divide-slate-100/80">
                <div className="flex items-center justify-between px-6 py-5 transition-colors hover:bg-slate-50/70">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                      <Rocket className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-slate-950">Project Skyfall SaaS</p>
                      <p className="mt-1 text-sm text-slate-500">Oct 24, 2023</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">84/100</span>
                </div>

                <div className="flex items-center justify-between px-6 py-5 transition-colors hover:bg-slate-50/70">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                      <Box className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-slate-950">BioTech R&amp;D Phase 2</p>
                      <p className="mt-1 text-sm text-slate-500">Oct 22, 2023</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">62/100</span>
                </div>

                <div className="flex items-center justify-between px-6 py-5 transition-colors hover:bg-slate-50/70">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-slate-950">Crypto Ledger Audit</p>
                      <p className="mt-1 text-sm text-slate-500">Oct 20, 2023</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-700">24/100</span>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-5 space-y-8">
            <div className="rounded-[32px] border border-slate-900/10 bg-[linear-gradient(135deg,#16233f,#254673_62%,#2d6cdf)] p-6 text-white shadow-[0_28px_70px_rgba(15,23,42,0.22)]">
              <div className="relative z-10 flex-1">
                <div className="mb-4 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--brand-amber)]" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-100">AI Intelligence Briefing</span>
                </div>
                
                {briefing ? (
                  <p className="text-[27px] font-semibold leading-[1.3] tracking-[-0.03em] text-white">
                    {briefing}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3 animate-pulse mt-2">
                    <div className="h-3 bg-white/20 rounded-full w-full"></div>
                    <div className="h-3 bg-white/20 rounded-full w-5/6"></div>
                    <div className="h-3 bg-white/20 rounded-full w-2/3"></div>
                  </div>
                )}
              </div>
              <div className="relative z-10 mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                  <span className="text-xs text-blue-100/75">Last updated: 09:12 AM</span>
                  <button className="inline-flex items-center gap-2 text-sm font-semibold text-blue-100 transition hover:text-white">
                    Take Action <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
