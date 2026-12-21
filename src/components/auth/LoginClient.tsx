"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/lib/auth-actions";
import { useAuth } from "@/components/auth/AuthProvider";

function getSafeNextPath(raw: string | null): string {
  if (!raw) return "/";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login")) {
    return raw;
  }
  return "/";
}

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const { user, isAdmin, loading, refreshAuth, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const res = await loginAction({ email, password });
    setSubmitting(false);

    if (!res.ok || !res.user) {
      setErrorMsg(res.error ?? "Authentication failed.");
      toast.error(res.error ?? "Authentication failed.");
      return;
    }

    await refreshAuth();
    toast.success(`Welcome, ${res.user.codename}`);
    router.push(nextPath);
    router.refresh();
  };

  if (loading) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-xl border border-zinc-800 bg-[#111216] p-8 text-center text-xs text-zinc-400">
        <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-amber-400" />
        Verifying encrypted session...
      </div>
    );
  }

  if (isAdmin && user) {
    return (
      <div className="mx-auto mt-10 max-w-md overflow-hidden rounded-xl border border-emerald-500/30 bg-[#111216] shadow-2xl">
        <div className="flex h-1.5 w-full">
          <div className="flex-1 bg-emerald-500" />
          <div className="flex-1 bg-amber-500" />
          <div className="flex-1 bg-zinc-800" />
        </div>
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                Active Encrypted Session
              </div>
              <h1 className="truncate text-lg font-bold text-zinc-100">
                {user.codename}
              </h1>
              <p className="truncate font-mono text-xs text-zinc-400">
                {user.email}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs text-zinc-400">
            Full command clearance is active. Create, Edit, Delete, and Quick
            Fix actions are unlocked across all 10 tables.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={nextPath}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Console
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-red-500/50 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-8 max-w-md overflow-hidden rounded-xl border border-zinc-800 bg-[#111216] shadow-2xl">
      <div className="flex h-1.5 w-full">
        <div className="flex-1 bg-amber-500" />
        <div className="flex-1 bg-zinc-700" />
        <div className="flex-1 bg-zinc-900" />
      </div>

      <div className="space-y-5 p-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-300">
            <Lock className="h-3 w-3" />
            AES-256-GCM COOKIE • BCRYPT • POSTGRES RLS
          </div>
          <h1 className="font-mono text-lg font-bold tracking-wider text-zinc-100">
            BLACKOPS <span className="text-amber-400">{"//"}</span> COMMAND LOGIN
          </h1>
          <p className="text-xs text-zinc-400">
            Public browsing remains open in read-only mode. Authenticate to
            unlock full Create, Edit, Delete, and Quick Fix clearance.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-300">Command Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@blackops.org"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-300">Password</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter command password"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pr-10 pl-3 text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-2.5 right-2.5 text-zinc-500 transition hover:text-zinc-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Authenticate Session
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-zinc-800/80 pt-4 text-[11px] text-zinc-500">
          <span>Public registration is disabled.</span>
          <Link href="/" className="text-zinc-400 transition hover:text-zinc-200">
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
