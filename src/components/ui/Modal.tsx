"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  accentPrimary?: string;
  accentSecondary?: string;
  accentTertiary?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-2xl",
  accentPrimary,
  accentSecondary,
  accentTertiary,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#111216] shadow-2xl",
          maxWidthClass
        )}
      >
        {(accentPrimary || accentSecondary || accentTertiary) && (
          <div className="flex h-1.5 w-full shrink-0">
            <div
              className="h-full flex-1"
              style={{ backgroundColor: accentPrimary ?? "#f59e0b" }}
            />
            <div
              className="h-full flex-1"
              style={{ backgroundColor: accentSecondary ?? "#27272a" }}
            />
            {accentTertiary && (
              <div
                className="h-full flex-1"
                style={{ backgroundColor: accentTertiary }}
              />
            )}
          </div>
        )}

        <div className="flex items-start justify-between gap-4 border-b border-zinc-800/80 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold tracking-tight text-zinc-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate font-mono text-xs text-zinc-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
