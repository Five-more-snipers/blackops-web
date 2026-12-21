"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  Crosshair,
  Database,
  LayoutDashboard,
  Lock,
  LogOut,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthProvider";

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
  const { user, isAdmin, loading, logout } = useAuth();
  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?next=${encodeURIComponent(pathname)}`
      : "/login";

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

        <div className="flex flex-wrap items-center gap-2">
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

          <div className="flex items-center gap-1.5 border-l border-zinc-800 pl-2">
            {isAdmin && user ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  {user.codename}
                </span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-red-500/40 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : !loading ? (
              <>
                <span className="hidden rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-[10px] text-zinc-500 sm:inline-block">
                  READ-ONLY
                </span>
                <Link
                  href={loginHref}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Login</span>
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
