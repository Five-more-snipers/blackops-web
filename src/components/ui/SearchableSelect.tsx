"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badgeColor?: string;
}

interface SearchableSelectProps {
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  disabledPlaceholder?: string;
  allowClear?: boolean;
  emptyMessage?: string;
  mismatchOption?: SearchableOption | null;
  className?: string;
}

export function SearchableSelect({
  name,
  value,
  onChange,
  options,
  placeholder = "— Not selected —",
  searchPlaceholder = "Type to search...",
  disabled = false,
  disabledPlaceholder,
  allowClear = true,
  emptyMessage = "No matching options",
  mismatchOption = null,
  className,
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openUpward, setOpenUpward] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const isMismatch = Boolean(value && !selectedOption && mismatchOption);
  const displayOption = selectedOption ?? (isMismatch ? mismatchOption : null);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) =>
      [opt.label, opt.value, opt.sublabel ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 230 && rect.top > spaceBelow);
      setActiveIndex(0);
      setQuery("");
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery("");
      triggerRef.current?.focus();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const chosen = filteredOptions[activeIndex];
      if (chosen) {
        handleSelect(chosen.value);
      }
    }
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          type="button"
          data-field={name}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={toggleOpen}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition focus:outline-none",
            disabled
              ? "cursor-not-allowed border-zinc-800/70 bg-zinc-900/60 text-zinc-500 opacity-55"
              : isMismatch
                ? "border-amber-500/60 bg-amber-950/20 text-zinc-100 hover:border-amber-400 focus:border-amber-400"
                : "border-zinc-800 bg-zinc-950 text-zinc-100 hover:border-zinc-700 focus:border-amber-500/60",
            allowClear && value && !disabled && "pr-12"
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {displayOption ? (
              <>
                {displayOption.badgeColor && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: displayOption.badgeColor }}
                  />
                )}
                <span className="truncate">{displayOption.label}</span>
                {displayOption.sublabel && (
                  <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                    {displayOption.sublabel}
                  </span>
                )}
                {isMismatch && (
                  <span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    Mismatch
                  </span>
                )}
              </>
            ) : (
              <span className="truncate text-zinc-500">
                {disabled ? (disabledPlaceholder ?? placeholder) : placeholder}
              </span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-zinc-500 transition",
              open && "rotate-180"
            )}
          />
        </button>

        {allowClear && value && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${name ?? "selection"}`}
            data-clear-field={name}
            onClick={(e) => {
              e.stopPropagation();
              handleSelect("");
            }}
            className="absolute right-7 rounded p-0.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isMismatch && !disabled && (
        <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-300">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Legacy value does not match current parent. Replace or clear it.</span>
        </div>
      )}

      {open && !disabled && (
        <div
          className={cn(
            "absolute left-0 z-50 w-full overflow-hidden rounded-lg border border-zinc-700 bg-[#111216] shadow-2xl",
            openUpward ? "bottom-full mb-1" : "top-full mt-1"
          )}
        >
          <div className="relative border-b border-zinc-800 p-2">
            <Search className="pointer-events-none absolute top-4 left-4 h-3.5 w-3.5 text-zinc-500" />
            <input
              ref={searchInputRef}
              type="text"
              data-search-input={name}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-1.5 pr-2.5 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>

          <div role="listbox" className="max-h-48 overflow-y-auto p-1">
            {allowClear && value && (
              <button
                type="button"
                data-option-value=""
                onClick={() => handleSelect("")}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100"
              >
                <X className="h-3 w-3 shrink-0" />
                <span>— Clear selection —</span>
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-2.5 py-3 text-center text-[11px] text-zinc-500">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-option-value={opt.value}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition",
                      isSelected
                        ? "bg-amber-500/15 text-amber-200"
                        : isActive
                          ? "bg-zinc-800/80 text-zinc-100"
                          : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.badgeColor && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.badgeColor }}
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
