"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { primaryNavigation } from "@/components/layout/navigation";
import { cn } from "@/lib/utils";

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-4 left-4 right-4 z-50 md:hidden">
      <div className="shell-panel flex items-center justify-between rounded-[28px] px-3 py-3 shadow-[0_20px_60px_rgba(15,23,42,0.16)]">
        {primaryNavigation.map((link) => {
        const isActive = pathname === link.href || (link.href !== "/dashboard" && pathname?.startsWith(`${link.href}/`));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center rounded-2xl px-2 py-2 text-center transition-all",
              isActive ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10" : "text-slate-500"
            )}
          >
            <link.icon size={18} />
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em]">
              {link.label.replace(" Idea", "")}
            </span>
          </Link>
        );
      })}
      </div>
    </nav>
  );
}
