"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Command, Search, Sparkles } from "lucide-react";

import ProfileDropdown from "@/components/layout/ProfileDropdown";
import { Button } from "@/components/ui/button";

const titles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Mission Control",
    subtitle: "Track traction, momentum, and the work that needs attention next.",
  },
  "/evaluate": {
    title: "Evaluate Ideas",
    subtitle: "Pressure-test new ventures with AI-guided market and viability signals.",
  },
  "/ideas": {
    title: "Idea Pipeline",
    subtitle: "Keep promising concepts organized, reviewed, and ready to act on.",
  },
  "/management": {
    title: "Command Centre",
    subtitle: "Run operations, coordinate teams, and dispatch work from one place.",
  },
  "/management/finance": {
    title: "Finance",
    subtitle: "Monitor spend, capture new records, and keep runway visible.",
  },
  "/management/tasks": {
    title: "Tasks",
    subtitle: "Move work forward with cleaner ownership, status, and deadlines.",
  },
  "/management/notes": {
    title: "Notes",
    subtitle: "Capture the details that help the team stay aligned and decisive.",
  },
  "/management/calendar": {
    title: "Calendar",
    subtitle: "See upcoming commitments and keep the operating rhythm tight.",
  },
  "/management/staff": {
    title: "Staff",
    subtitle: "Review team structure, roles, and the people behind execution.",
  },
};

export default function AppTopbar() {
  const pathname = usePathname();

  const current =
    Object.entries(titles)
      .sort((a, b) => b[0].length - a[0].length)
      .find(([key]) => pathname === key || pathname?.startsWith(`${key}/`))?.[1] ??
    {
      title: "IdeaForge",
      subtitle: "A sharper operating layer for teams building new ventures.",
    };

  return (
    <header className="sticky top-0 z-40">
      <div className="shell-panel mx-4 mt-4 flex flex-col gap-5 rounded-[28px] px-5 py-5 shadow-[0_18px_60px_rgba(15,23,42,0.12)] md:mx-6 md:px-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-[var(--brand-amber)]" />
              Venture OS
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-[-0.04em] text-slate-950 md:text-3xl">
                {current.title}
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 md:text-[15px]">{current.subtitle}</p>
            </div>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <Button
              variant="outline"
              size="lg"
              className="h-11 rounded-2xl border-white/70 bg-white/75 px-4 text-slate-600 shadow-none hover:bg-white"
            >
              <Search className="h-4 w-4" />
              Search
              <span className="ml-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                <Command className="mr-1 inline h-3 w-3" />
                K
              </span>
            </Button>
            <button className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 bg-white/75 text-slate-500 transition hover:bg-white hover:text-slate-900">
              <Bell className="h-4 w-4" />
              <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-rose-500" />
            </button>
            <ProfileDropdown />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/evaluate"
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4 text-[var(--brand-amber)]" />
            Start New Evaluation
          </Link>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[var(--surface-strong)] px-4 py-2 text-sm text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            System status stable
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[var(--surface-strong)] px-4 py-2 text-sm text-slate-600">
            3 active reviews this week
          </div>
        </div>
      </div>
    </header>
  );
}
