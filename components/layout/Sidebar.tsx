"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Shield, User } from "lucide-react";
import { useEffect, useState } from "react";

import { operationsNavigation, primaryNavigation } from "@/components/layout/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('profiles').select('role').eq('id', user.id).single().then(({ data }) => {
          setIsAdmin(data?.role === "admin");
        });
      }
    });
  }, []);

  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-screen w-[288px] px-5 py-5 md:flex">
      <div className="flex h-full w-full flex-col rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(15,23,42,0.88))] p-5 text-white shadow-[0_30px_80px_rgba(15,23,42,0.38)] backdrop-blur-xl">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--brand-blue),var(--brand-indigo))] text-white shadow-lg shadow-blue-950/30">
            <ArrowUpRight size={18} />
          </div>
          <div>
            <h1 className="text-xl font-semibold leading-none tracking-[-0.04em]">IdeaForge</h1>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-400">
              Venture Operating System
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-[24px] border border-white/10 bg-white/5 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">Today</p>
          <p className="mt-3 text-2xl font-semibold tracking-[-0.05em] text-white">Focus where momentum compounds.</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Review opportunities, clear blockers, and keep the team moving with confidence.
          </p>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto pr-1">
          <div className="space-y-2">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Workspace</p>
            {primaryNavigation.map((link) => {
              const isActive =
                pathname === link.href || (link.href !== "/dashboard" && pathname?.startsWith(`${link.href}/`));

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-3 py-3 transition-all",
                    isActive
                      ? "bg-white text-slate-950 shadow-lg shadow-slate-950/10"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl border transition-all",
                      isActive
                        ? "border-slate-200 bg-slate-100 text-slate-900"
                        : "border-white/10 bg-white/5 text-slate-300 group-hover:border-white/20 group-hover:bg-white/10"
                    )}
                  >
                    <link.icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{link.label}</p>
                    <p className={cn("truncate text-xs", isActive ? "text-slate-500" : "text-slate-500 group-hover:text-slate-400")}>
                      {link.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Operations</p>
            {operationsNavigation.map((link) => {
              const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-3 py-3 transition-all",
                    isActive
                      ? "bg-white/12 text-white"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  )}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all group-hover:border-white/20 group-hover:bg-white/10">
                    <link.icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{link.label}</p>
                    <p className="truncate text-xs text-slate-500 group-hover:text-slate-400">{link.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="mt-6 space-y-2 border-t border-white/10 pt-5">
          <Link
            href="/management/staff"
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3 py-3 font-medium transition-colors",
              pathname === "/management/staff" ? "bg-white/12 text-white" : "text-slate-300 hover:bg-white/8 hover:text-white"
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
              <User size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold">Staff</p>
              <p className="text-xs text-slate-500">Team roster</p>
            </div>
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-3 rounded-2xl px-3 py-3 font-medium text-indigo-200 transition-colors hover:bg-indigo-400/10 hover:text-white"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-300/20 bg-indigo-400/10">
                <Shield size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold">Admin Panel</p>
                <p className="text-xs text-indigo-200/70">Secure controls</p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
