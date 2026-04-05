"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Bell, CalendarPlus2, CheckSquare, ChevronDown, FileText, Lightbulb, MailPlus, Plus, Search, Sparkles } from "lucide-react";
import ProfileDropdown from "@/components/layout/ProfileDropdown";
import { withReturnTo } from "@/lib/return-to";

function AppTopbarContent() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ""}`;
  const quickActions = [
    {
      href: withReturnTo("/management/tasks/new", currentPath),
      label: "Create Task",
      description: "Add a new task for execution.",
      icon: CheckSquare,
    },
    {
      href: withReturnTo("/management/notes/new", currentPath),
      label: "Create Note",
      description: "Capture a memo or quick document.",
      icon: FileText,
    },
    {
      href: withReturnTo("/management/email?compose=true", currentPath),
      label: "Draft Email",
      description: "Open compose with workspace recipients.",
      icon: MailPlus,
    },
    {
      href: "/management/calendar",
      label: "Plan Meeting",
      description: "Jump into calendar planning.",
      icon: CalendarPlus2,
    },
    {
      href: "/evaluate",
      label: "Evaluate Idea",
      description: "Run a quick idea evaluation.",
      icon: Lightbulb,
    },
  ];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 flex w-full items-center justify-between gap-4 border-b border-slate-200/80 bg-[rgba(247,249,251,0.82)] px-4 py-4 backdrop-blur-xl md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative w-full max-w-xl text-slate-400 focus-within:text-secondary">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" />
          <input
            className="w-full rounded-full bg-[#f0f4f7] py-2 pl-10 pr-4 text-sm text-slate-900 transition-all focus:border-transparent focus:ring-2 focus:ring-[#455f87]/15"
            placeholder="Search teams, tasks, ideas, or members..."
            type="text"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center gap-2 rounded-full bg-[#35527d] px-3 py-2 text-sm font-semibold text-white shadow-[0_18px_34px_rgba(53,82,125,0.18)] transition hover:bg-[#2c4567]"
          >
            <Plus className="h-4 w-4" />
            <ChevronDown className={`h-4 w-4 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-80 overflow-hidden rounded-[1.4rem] border border-slate-200 bg-white shadow-[0_24px_60px_rgba(42,52,57,0.14)]">
              <div className="border-b border-slate-100 bg-[#f8fafc] px-4 py-3">
                <div className="flex items-center gap-2 text-[#35527d]">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em]">Quick Execution</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">Start something new without leaving the current page context.</p>
              </div>
              <div className="p-2">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-start gap-3 rounded-2xl px-3 py-3 transition hover:bg-[#f6f8fb]"
                  >
                    <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-[#35527d]">
                      <action.icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#243041]">{action.label}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{action.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
          <button className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-[#f0f4f7]">
            <Bell className="h-5 w-5" />
          </button>
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}

function AppTopbarFallback() {
  return (
    <header className="sticky top-0 z-40 flex w-full items-center justify-between gap-4 border-b border-slate-200/80 bg-[rgba(247,249,251,0.82)] px-4 py-4 backdrop-blur-xl md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="h-10 w-full max-w-xl rounded-full bg-[#f0f4f7]" />
      </div>
      <div className="flex items-center gap-3">
        <div className="h-10 w-20 rounded-full bg-[#35527d]" />
        <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
          <div className="h-10 w-10 rounded-full bg-[#f0f4f7]" />
          <div className="h-10 w-10 rounded-full bg-[#f0f4f7]" />
        </div>
      </div>
    </header>
  );
}

export default function AppTopbar() {
  return (
    <Suspense fallback={<AppTopbarFallback />}>
      <AppTopbarContent />
    </Suspense>
  );
}
