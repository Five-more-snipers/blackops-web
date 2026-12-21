"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Loader2,
  Lock,
  Search,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  saveGadgetAction,
  savePersonnelAction,
  saveReferenceAction,
  saveWeaponAction,
} from "@/lib/actions";
import type {
  AuditCategory,
  AuditRecordItem,
  AuditReport,
  AuditSeverity,
  AuditTableKey,
} from "@/lib/audit";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/components/auth/AuthProvider";
import type { BlackopsSnapshot, ReferenceTableName } from "@/types/database";

interface AuditClientProps {
  snapshot: BlackopsSnapshot;
  report: AuditReport;
}

interface QuickFixState {
  item: AuditRecordItem;
  // Shared
  name: string;
  description: string;
  // Reference & Arsenal FKs
  country_code: string;
  faction_code: string;
  group_code: string;
  manufacturer_code: string;
  class_code: string;
  // Personnel fields
  nickname: string;
  sub_group_code: string;
  rank_code: string;
  weapon_1_code: string;
  weapon_2_code: string;
  gadget_1_code: string;
  gadget_2_code: string;
  // Preserved color fields so reference updates never overwrite existing colors
  color?: string;
  primary_color?: string;
  secondary_color?: string;
  tertiary_color?: string;
}

export function AuditClient({ snapshot, report }: AuditClientProps) {
  const router = useRouter();
  const { isAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [tableFilter, setTableFilter] = useState<AuditTableKey | "">("");
  const [severityFilter, setSeverityFilter] = useState<AuditSeverity | "">("");
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | "">("");

  const [fixState, setFixState] = useState<QuickFixState | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return report.items.filter((item) => {
      if (tableFilter && item.table !== tableFilter) return false;
      if (severityFilter && item.severity !== severityFilter) return false;
      if (
        categoryFilter &&
        !item.gaps.some((g) => g.category === categoryFilter)
      ) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        item.code,
        item.name,
        item.tableLabel,
        ...item.gaps.map((g) => g.label),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [report.items, search, tableFilter, severityFilter, categoryFilter]);

  const openQuickFix = (item: AuditRecordItem) => {
    const base: QuickFixState = {
      item,
      name: item.name,
      description: "",
      country_code: "",
      faction_code: "",
      group_code: "",
      manufacturer_code: "",
      class_code: "",
      nickname: "",
      sub_group_code: "",
      rank_code: "",
      weapon_1_code: "",
      weapon_2_code: "",
      gadget_1_code: "",
      gadget_2_code: "",
    };

    switch (item.table) {
      case "personnel": {
        const p = snapshot.personnel.find((x) => x.code === item.code);
        if (!p) return;
        setFixState({
          ...base,
          name: p.full_name,
          nickname: p.nickname ?? "",
          country_code: p.country_code ?? "",
          faction_code: p.faction_code ?? "",
          group_code: p.group_code ?? "",
          sub_group_code: p.sub_group_code ?? "",
          rank_code: p.rank_code ?? "",
          class_code: p.class_code ?? "",
          weapon_1_code: p.weapon_1_code ?? "",
          weapon_2_code: p.weapon_2_code ?? "",
          gadget_1_code: p.gadget_1_code ?? "",
          gadget_2_code: p.gadget_2_code ?? "",
          description: p.description ?? "",
        });
        return;
      }
      case "weapon": {
        const w = snapshot.weapons.find((x) => x.code === item.code);
        if (!w) return;
        setFixState({
          ...base,
          name: w.name,
          manufacturer_code: w.manufacturer_code ?? "",
          description: w.description ?? "",
        });
        return;
      }
      case "gadget": {
        const g = snapshot.gadgets.find((x) => x.code === item.code);
        if (!g) return;
        setFixState({
          ...base,
          name: g.name,
          manufacturer_code: g.manufacturer_code ?? "",
          class_code: g.class_code ?? "",
          description: g.description ?? "",
        });
        return;
      }
      case "faction": {
        const f = snapshot.factions.find((x) => x.code === item.code);
        if (!f) return;
        setFixState({
          ...base,
          name: f.name,
          description: f.description ?? "",
          primary_color: f.primary_color,
          secondary_color: f.secondary_color,
          tertiary_color: f.tertiary_color,
        });
        return;
      }
      case "faction_group": {
        const g = snapshot.factionGroups.find((x) => x.code === item.code);
        if (!g) return;
        setFixState({
          ...base,
          name: g.name,
          faction_code: g.faction_code ?? "",
          description: g.description ?? "",
          primary_color: g.primary_color,
          secondary_color: g.secondary_color,
          tertiary_color: g.tertiary_color,
        });
        return;
      }
      case "sub_group": {
        const sg = snapshot.subGroups.find((x) => x.code === item.code);
        if (!sg) return;
        setFixState({
          ...base,
          name: sg.name,
          group_code: sg.group_code ?? "",
          description: sg.description ?? "",
          primary_color: sg.primary_color,
          secondary_color: sg.secondary_color,
        });
        return;
      }
      case "rank_level": {
        const r = snapshot.rankLevels.find((x) => x.code === item.code);
        if (!r) return;
        setFixState({
          ...base,
          name: r.name,
          faction_code: r.faction_code ?? "",
          description: r.description ?? "",
        });
        return;
      }
      case "class_type": {
        const c = snapshot.classTypes.find((x) => x.code === item.code);
        if (!c) return;
        setFixState({
          ...base,
          name: c.name,
          color: c.color,
          description: c.description ?? "",
        });
        return;
      }
      case "manufacturer": {
        const m = snapshot.manufacturers.find((x) => x.code === item.code);
        if (!m) return;
        setFixState({
          ...base,
          name: m.name,
          country_code: m.country_code ?? "",
          description: m.description ?? "",
        });
        return;
      }
      case "country": {
        const c = snapshot.countries.find((x) => x.code === item.code);
        if (!c) return;
        setFixState({
          ...base,
          name: c.name,
          description: c.description ?? "",
        });
        return;
      }
    }
  };

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixState) return;

    setSaving(true);
    const { item } = fixState;
    let res: { ok: boolean; error?: string };

    if (item.table === "personnel") {
      res = await savePersonnelAction("edit", {
        code: item.code,
        full_name: fixState.name,
        nickname: fixState.nickname,
        country_code: fixState.country_code,
        faction_code: fixState.faction_code,
        group_code: fixState.group_code,
        sub_group_code: fixState.sub_group_code,
        rank_code: fixState.rank_code,
        class_code: fixState.class_code,
        weapon_1_code: fixState.weapon_1_code,
        weapon_2_code: fixState.weapon_2_code,
        gadget_1_code: fixState.gadget_1_code,
        gadget_2_code: fixState.gadget_2_code,
        description: fixState.description,
      });
    } else if (item.table === "weapon") {
      res = await saveWeaponAction("edit", {
        code: item.code,
        name: fixState.name,
        manufacturer_code: fixState.manufacturer_code,
        description: fixState.description,
      });
    } else if (item.table === "gadget") {
      res = await saveGadgetAction("edit", {
        code: item.code,
        name: fixState.name,
        manufacturer_code: fixState.manufacturer_code,
        class_code: fixState.class_code,
        description: fixState.description,
      });
    } else {
      const payload: Record<string, string | undefined> = {
        code: item.code,
        name: fixState.name,
        description: fixState.description,
      };
      if (item.table === "manufacturer") {
        payload.country_code = fixState.country_code;
      }
      if (item.table === "faction_group" || item.table === "rank_level") {
        payload.faction_code = fixState.faction_code;
      }
      if (item.table === "sub_group") {
        payload.group_code = fixState.group_code;
      }
      if (item.table === "class_type") {
        payload.color = fixState.color;
      }
      if (item.table === "sub_group") {
        payload.primary_color = fixState.primary_color;
        payload.secondary_color = fixState.secondary_color;
      }
      if (item.table === "faction" || item.table === "faction_group") {
        payload.primary_color = fixState.primary_color;
        payload.secondary_color = fixState.secondary_color;
        payload.tertiary_color = fixState.tertiary_color;
      }
      res = await saveReferenceAction(
        item.table as ReferenceTableName,
        "edit",
        payload
      );
    }

    setSaving(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to update record.");
      return;
    }

    toast.success(`${item.code} updated.`);
    setFixState(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800/90 bg-[#111216] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-amber-400">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Database Completeness Inspector
          </div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Data Audit &amp; Gap Detector
          </h1>
          <p className="text-xs text-zinc-400">
            Automatically scans all 10 tables for empty or placeholder
            descriptions, missing relations, and incomplete personnel loadouts.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:shrink-0">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold text-amber-400">
              {report.overall.completenessPercent}%
            </div>
            <div className="text-[10px] text-zinc-400">Complete</div>
          </div>
          <div className="rounded-lg border border-red-900/40 bg-red-950/20 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold text-red-400">
              {report.overall.highCount}
            </div>
            <div className="text-[10px] text-red-300/80">High Priority</div>
          </div>
          <div className="rounded-lg border border-amber-900/40 bg-amber-950/20 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold text-amber-300">
              {report.overall.mediumCount}
            </div>
            <div className="text-[10px] text-amber-200/70">Partial Gaps</div>
          </div>
        </div>
      </div>

      {/* Per-Table Health Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {report.tableSummaries.map((summary) => {
          const active = tableFilter === summary.table;
          const clean = summary.incompleteCount === 0;

          return (
            <button
              key={summary.table}
              type="button"
              onClick={() =>
                setTableFilter(active ? "" : summary.table)
              }
              className={cn(
                "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition",
                active
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-200"
                  : "border-zinc-800/80 bg-[#111216] text-zinc-300 hover:border-zinc-700"
              )}
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{summary.label}</div>
                <div className="font-mono text-[10px] text-zinc-500">
                  {summary.incompleteCount}/{summary.total} gaps
                </div>
              </div>
              {clean ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <span className="shrink-0 rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-300">
                  {summary.incompleteCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="grid gap-2.5 rounded-xl border border-zinc-800/80 bg-[#111216] p-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, or gap..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        <select
          value={tableFilter}
          onChange={(e) =>
            setTableFilter(e.target.value as AuditTableKey | "")
          }
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Tables ({report.items.length})</option>
          {report.tableSummaries.map((s) => (
            <option key={s.table} value={s.table}>
              {s.label} ({s.incompleteCount})
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) =>
            setSeverityFilter(e.target.value as AuditSeverity | "")
          }
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Severities</option>
          <option value="high">High Priority Only</option>
          <option value="medium">Partial / Optional Only</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as AuditCategory | "")
          }
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Gap Categories</option>
          <option value="description">Descriptions</option>
          <option value="relation">Missing Relations</option>
          <option value="loadout">Loadout Gaps</option>
        </select>
      </div>

      {/* Flagged Records */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-zinc-800/90 bg-[#111216] px-4 py-10 text-center text-sm text-zinc-400">
          {report.items.length === 0
            ? "All records across all 10 tables are complete!"
            : "No incomplete records match the current filters."}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <div
              key={`${item.table}:${item.code}`}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216] transition hover:border-zinc-700"
            >
              <div>
                <div
                  className={cn(
                    "h-1 w-full",
                    item.severity === "high" ? "bg-red-500" : "bg-amber-500"
                  )}
                />
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {item.tableLabel}
                        </span>
                        <span className="font-mono text-xs text-amber-400">
                          {item.code}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate text-sm font-semibold text-zinc-100">
                        {item.name}
                      </h3>
                    </div>

                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold",
                        item.severity === "high"
                          ? "border-red-500/40 bg-red-500/15 text-red-300"
                          : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                      )}
                    >
                      <AlertCircle className="h-3 w-3" />
                      {item.severity === "high" ? "High" : "Partial"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {item.gaps.map((gap) => (
                      <span
                        key={gap.field}
                        className={cn(
                          "rounded border px-2 py-0.5 text-[11px]",
                          gap.severity === "high"
                            ? "border-red-900/60 bg-red-950/30 text-red-200"
                            : "border-amber-900/60 bg-amber-950/30 text-amber-200"
                        )}
                      >
                        {gap.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800/70 bg-zinc-950/40 px-4 py-2.5">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => openQuickFix(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Quick Fix
                  </button>
                ) : (
                  <Link
                    href="/login?next=/audit"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 transition hover:text-amber-200"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Sign in to Fix
                  </Link>
                )}
                <Link
                  href={item.sourceHref}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 transition hover:text-zinc-200"
                >
                  Open Page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inline Quick Fix Modal */}
      <Modal
        open={fixState !== null}
        onClose={() => !saving && setFixState(null)}
        title={`Quick Fix: ${fixState?.name ?? ""}`}
        subtitle={
          fixState
            ? `${fixState.item.tableLabel} • ${fixState.item.code}`
            : undefined
        }
        accentPrimary="#f59e0b"
        accentSecondary="#27272a"
        maxWidthClass="max-w-2xl"
      >
        {fixState && (
          <form onSubmit={handleQuickSave} className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
              {fixState.item.gaps.map((g) => (
                <span
                  key={g.field}
                  className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300"
                >
                  {g.label}
                </span>
              ))}
            </div>

            {fixState.item.table === "personnel" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Nickname</span>
                  <input
                    value={fixState.nickname}
                    onChange={(e) =>
                      setFixState({ ...fixState, nickname: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Country</span>
                  <select
                    value={fixState.country_code}
                    onChange={(e) =>
                      setFixState({ ...fixState, country_code: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Faction</span>
                  <select
                    value={fixState.faction_code}
                    onChange={(e) =>
                      setFixState({ ...fixState, faction_code: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.factions.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.name} ({f.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Group</span>
                  <select
                    value={fixState.group_code}
                    onChange={(e) =>
                      setFixState({ ...fixState, group_code: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.factionGroups.map((g) => (
                      <option key={g.code} value={g.code}>
                        {g.name} ({g.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Sub-Group</span>
                  <select
                    value={fixState.sub_group_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        sub_group_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.subGroups.map((sg) => (
                      <option key={sg.code} value={sg.code}>
                        {sg.name} ({sg.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Rank</span>
                  <select
                    value={fixState.rank_code}
                    onChange={(e) =>
                      setFixState({ ...fixState, rank_code: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.rankLevels.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Class</span>
                  <select
                    value={fixState.class_code}
                    onChange={(e) =>
                      setFixState({ ...fixState, class_code: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.classTypes.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">
                    Primary Weapon
                  </span>
                  <select
                    value={fixState.weapon_1_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        weapon_1_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— None —</option>
                    {snapshot.weapons.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">
                    Secondary Weapon
                  </span>
                  <select
                    value={fixState.weapon_2_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        weapon_2_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— None —</option>
                    {snapshot.weapons.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Gadget 1</span>
                  <select
                    value={fixState.gadget_1_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        gadget_1_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— None —</option>
                    {snapshot.gadgets.map((g) => (
                      <option key={g.code} value={g.code}>
                        {g.name} ({g.code})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">Gadget 2</span>
                  <select
                    value={fixState.gadget_2_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        gadget_2_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— None —</option>
                    {snapshot.gadgets.map((g) => (
                      <option key={g.code} value={g.code}>
                        {g.name} ({g.code})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {(fixState.item.table === "weapon" ||
              fixState.item.table === "gadget") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium text-zinc-300">
                    Manufacturer
                  </span>
                  <select
                    value={fixState.manufacturer_code}
                    onChange={(e) =>
                      setFixState({
                        ...fixState,
                        manufacturer_code: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  >
                    <option value="">— Not selected —</option>
                    {snapshot.manufacturers.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.name} ({m.code})
                      </option>
                    ))}
                  </select>
                </label>

                {fixState.item.table === "gadget" && (
                  <label className="space-y-1">
                    <span className="font-medium text-zinc-300">Class</span>
                    <select
                      value={fixState.class_code}
                      onChange={(e) =>
                        setFixState({ ...fixState, class_code: e.target.value })
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                    >
                      <option value="">— All / General —</option>
                      {snapshot.classTypes.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            {fixState.item.table === "manufacturer" && (
              <label className="block space-y-1">
                <span className="font-medium text-zinc-300">Country</span>
                <select
                  value={fixState.country_code}
                  onChange={(e) =>
                    setFixState({ ...fixState, country_code: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="">— Not selected —</option>
                  {snapshot.countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {(fixState.item.table === "faction_group" ||
              fixState.item.table === "rank_level") && (
              <label className="block space-y-1">
                <span className="font-medium text-zinc-300">Faction</span>
                <select
                  value={fixState.faction_code}
                  onChange={(e) =>
                    setFixState({ ...fixState, faction_code: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="">— Not selected —</option>
                  {snapshot.factions.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.name} ({f.code})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {fixState.item.table === "sub_group" && (
              <label className="block space-y-1">
                <span className="font-medium text-zinc-300">Group</span>
                <select
                  value={fixState.group_code}
                  onChange={(e) =>
                    setFixState({ ...fixState, group_code: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="">— Not selected —</option>
                  {snapshot.factionGroups.map((g) => (
                    <option key={g.code} value={g.code}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1">
              <span className="font-medium text-zinc-300">Description</span>
              <textarea
                rows={4}
                value={fixState.description}
                onChange={(e) =>
                  setFixState({ ...fixState, description: e.target.value })
                }
                placeholder="Write a proper description to resolve missing/placeholder warnings..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => setFixState(null)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 font-medium text-zinc-200 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Fix
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
