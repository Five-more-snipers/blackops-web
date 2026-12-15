"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  Crosshair,
  Database,
  LayoutDashboard,
  Shield,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/personnel", label: "Personnel", icon: Users },
  { href: "/arsenal", label: "Arsenal", icon: Crosshair },
  { href: "/factions", label: "Factions & Units", icon: Shield },
  { href: "/reference", label: "Master Data", icon: Database },
  { href: "/audit", label: "Data Audit", icon: ClipboardCheck },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-zinc-100 transition hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 font-mono text-xs font-bold text-amber-400">
            BO
          </span>
          <div className="leading-tight">
            <div className="font-mono text-xs font-bold tracking-widest text-zinc-100">
              BLACKOPS <span className="text-amber-400">{"//"}</span> DB
            </div>
            <div className="text-[11px] text-zinc-500">
              Tactical Registry &amp; Loadout Console
            </div>
          </div>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition",
                  active
                    ? "border border-amber-500/40 bg-amber-500/15 text-amber-300"
                    : "border border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
