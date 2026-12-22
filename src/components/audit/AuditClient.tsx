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
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/ui/SearchableSelect";
import {
  getValidGadgetsForClass,
  getValidGroupsForFaction,
  getValidRanksForFaction,
  getValidSubGroupsForGroup,
  isGadgetValidForClass,
  isUniversalGadgetClass,
} from "@/lib/relations";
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

  const validFixGroups = useMemo(
    () =>
      getValidGroupsForFaction(
        snapshot.factionGroups,
        fixState?.faction_code ?? ""
      ),
    [snapshot.factionGroups, fixState?.faction_code]
  );
  const validFixSubGroups = useMemo(
    () =>
      getValidSubGroupsForGroup(
        snapshot.subGroups,
        fixState?.group_code ?? ""
      ),
    [snapshot.subGroups, fixState?.group_code]
  );
  const validFixRanks = useMemo(
    () =>
      getValidRanksForFaction(
        snapshot.rankLevels,
        fixState?.faction_code ?? ""
      ),
    [snapshot.rankLevels, fixState?.faction_code]
  );
  const validFixGadgets = useMemo(
    () =>
      getValidGadgetsForClass(
        snapshot.gadgets,
        snapshot.classTypes,
        fixState?.class_code ?? ""
      ),
    [snapshot.gadgets, snapshot.classTypes, fixState?.class_code]
  );

  const fixUniversalGadgets = fixState?.class_code
    ? isUniversalGadgetClass(
        snapshot.classTypes.find((c) => c.code === fixState.class_code)
      )
    : false;

  const countryOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.countries.map((c) => ({
        value: c.code,
        label: c.name,
        sublabel: c.code,
      })),
    [snapshot.countries]
  );
  const factionOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.factions.map((f) => ({
        value: f.code,
        label: f.name,
        sublabel: f.code,
        badgeColor: f.primary_color,
      })),
    [snapshot.factions]
  );
  const allGroupOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.factionGroups.map((g) => ({
        value: g.code,
        label: g.name,
        sublabel: g.code,
        badgeColor: g.primary_color,
      })),
    [snapshot.factionGroups]
  );
  const validGroupOptions: SearchableOption[] = useMemo(
    () =>
      validFixGroups.map((g) => ({
        value: g.code,
        label: g.name,
        sublabel: g.code,
        badgeColor: g.primary_color,
      })),
    [validFixGroups]
  );
  const validSubGroupOptions: SearchableOption[] = useMemo(
    () =>
      validFixSubGroups.map((sg) => ({
        value: sg.code,
        label: sg.name,
        sublabel: sg.code,
        badgeColor: sg.primary_color,
      })),
    [validFixSubGroups]
  );
  const validRankOptions: SearchableOption[] = useMemo(
    () =>
      validFixRanks.map((r) => ({
        value: r.code,
        label: r.name,
        sublabel: r.code,
      })),
    [validFixRanks]
  );
  const classOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.classTypes.map((c) => ({
        value: c.code,
        label: c.name,
        sublabel: isUniversalGadgetClass(c) ? `${c.code} • Universal` : c.code,
        badgeColor: c.color,
      })),
    [snapshot.classTypes]
  );
  const weaponOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.weapons.map((w) => ({
        value: w.code,
        label: w.name,
        sublabel: w.code,
      })),
    [snapshot.weapons]
  );
  const validGadgetOptions: SearchableOption[] = useMemo(
    () =>
      validFixGadgets.map((g) => {
        const gClass = g.class_code
          ? snapshot.classTypes.find((c) => c.code === g.class_code)
          : null;
        return {
          value: g.code,
          label: g.name,
          sublabel: gClass ? `${g.code} • ${gClass.name}` : g.code,
          badgeColor: gClass?.color,
        };
      }),
    [validFixGadgets, snapshot.classTypes]
  );
  const manufacturerOptions: SearchableOption[] = useMemo(
    () =>
      snapshot.manufacturers.map((m) => ({
        value: m.code,
        label: m.name,
        sublabel: m.code,
      })),
    [snapshot.manufacturers]
  );

  const getFixMismatch = (
    code: string,
    validCodes: Set<string>,
    allRows: Array<{ code: string; name: string }>
  ): SearchableOption | null => {
    if (!code || validCodes.has(code)) return null;
    const raw = allRows.find((r) => r.code === code);
    return raw
      ? { value: raw.code, label: raw.name, sublabel: raw.code }
      : { value: code, label: code, sublabel: code };
  };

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
          <option value="mismatch">Relation Mismatches</option>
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

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Country
                  </span>
                  <SearchableSelect
                    name="country_code"
                    value={fixState.country_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, country_code: val })
                    }
                    options={countryOptions}
                    searchPlaceholder="Search country..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Faction
                  </span>
                  <SearchableSelect
                    name="faction_code"
                    value={fixState.faction_code}
                    onChange={(nextFaction) => {
                      const nextGroups = getValidGroupsForFaction(
                        snapshot.factionGroups,
                        nextFaction
                      );
                      const keepGroup = nextGroups.some(
                        (g) => g.code === fixState.group_code
                      );
                      const nextGroupCode = keepGroup
                        ? fixState.group_code
                        : "";
                      const nextSubGroups = getValidSubGroupsForGroup(
                        snapshot.subGroups,
                        nextGroupCode
                      );
                      const keepSubGroup = nextSubGroups.some(
                        (sg) => sg.code === fixState.sub_group_code
                      );
                      const nextRanks = getValidRanksForFaction(
                        snapshot.rankLevels,
                        nextFaction
                      );
                      const keepRank = nextRanks.some(
                        (r) => r.code === fixState.rank_code
                      );
                      setFixState({
                        ...fixState,
                        faction_code: nextFaction,
                        group_code: nextGroupCode,
                        sub_group_code: keepSubGroup
                          ? fixState.sub_group_code
                          : "",
                        rank_code: keepRank ? fixState.rank_code : "",
                      });
                    }}
                    options={factionOptions}
                    searchPlaceholder="Search faction..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">Group</span>
                  <SearchableSelect
                    name="group_code"
                    value={fixState.group_code}
                    onChange={(nextGroup) => {
                      const nextSubGroups = getValidSubGroupsForGroup(
                        snapshot.subGroups,
                        nextGroup
                      );
                      const keepSubGroup = nextSubGroups.some(
                        (sg) => sg.code === fixState.sub_group_code
                      );
                      setFixState({
                        ...fixState,
                        group_code: nextGroup,
                        sub_group_code: keepSubGroup
                          ? fixState.sub_group_code
                          : "",
                      });
                    }}
                    options={validGroupOptions}
                    mismatchOption={getFixMismatch(
                      fixState.group_code,
                      new Set(validFixGroups.map((g) => g.code)),
                      snapshot.factionGroups
                    )}
                    disabled={
                      !fixState.group_code &&
                      (!fixState.faction_code || validFixGroups.length === 0)
                    }
                    disabledPlaceholder={
                      !fixState.faction_code
                        ? "Select Faction first"
                        : "No groups for this Faction"
                    }
                    searchPlaceholder="Search group..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Sub-Group
                  </span>
                  <SearchableSelect
                    name="sub_group_code"
                    value={fixState.sub_group_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, sub_group_code: val })
                    }
                    options={validSubGroupOptions}
                    mismatchOption={getFixMismatch(
                      fixState.sub_group_code,
                      new Set(validFixSubGroups.map((sg) => sg.code)),
                      snapshot.subGroups
                    )}
                    disabled={
                      !fixState.sub_group_code &&
                      (!fixState.group_code || validFixSubGroups.length === 0)
                    }
                    disabledPlaceholder={
                      !fixState.group_code
                        ? "Select Group first"
                        : "No sub-groups for this Group"
                    }
                    searchPlaceholder="Search sub-group..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">Rank</span>
                  <SearchableSelect
                    name="rank_code"
                    value={fixState.rank_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, rank_code: val })
                    }
                    options={validRankOptions}
                    mismatchOption={getFixMismatch(
                      fixState.rank_code,
                      new Set(validFixRanks.map((r) => r.code)),
                      snapshot.rankLevels
                    )}
                    disabled={
                      !fixState.rank_code &&
                      (!fixState.faction_code || validFixRanks.length === 0)
                    }
                    disabledPlaceholder={
                      !fixState.faction_code
                        ? "Select Faction first"
                        : "No ranks for this Faction"
                    }
                    searchPlaceholder="Search rank..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">Class</span>
                  <SearchableSelect
                    name="class_code"
                    value={fixState.class_code}
                    onChange={(nextClass) => {
                      const g1 = snapshot.gadgets.find(
                        (g) => g.code === fixState.gadget_1_code
                      );
                      const g2 = snapshot.gadgets.find(
                        (g) => g.code === fixState.gadget_2_code
                      );
                      const keepG1 = isGadgetValidForClass(
                        g1,
                        snapshot.classTypes,
                        nextClass
                      );
                      const keepG2 = isGadgetValidForClass(
                        g2,
                        snapshot.classTypes,
                        nextClass
                      );
                      setFixState({
                        ...fixState,
                        class_code: nextClass,
                        gadget_1_code: keepG1 ? fixState.gadget_1_code : "",
                        gadget_2_code: keepG2 ? fixState.gadget_2_code : "",
                      });
                    }}
                    options={classOptions}
                    searchPlaceholder="Search class..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Primary Weapon
                  </span>
                  <SearchableSelect
                    name="weapon_1_code"
                    value={fixState.weapon_1_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, weapon_1_code: val })
                    }
                    options={weaponOptions}
                    placeholder="— None —"
                    searchPlaceholder="Search weapon..."
                  />
                </div>

                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Secondary Weapon
                  </span>
                  <SearchableSelect
                    name="weapon_2_code"
                    value={fixState.weapon_2_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, weapon_2_code: val })
                    }
                    options={weaponOptions}
                    placeholder="— None —"
                    searchPlaceholder="Search weapon..."
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-300">Gadget 1</span>
                    {fixUniversalGadgets && (
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Universal gadgets unlocked
                      </span>
                    )}
                  </div>
                  <SearchableSelect
                    name="gadget_1_code"
                    value={fixState.gadget_1_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, gadget_1_code: val })
                    }
                    options={validGadgetOptions}
                    mismatchOption={getFixMismatch(
                      fixState.gadget_1_code,
                      new Set(validFixGadgets.map((g) => g.code)),
                      snapshot.gadgets
                    )}
                    placeholder="— None —"
                    disabled={
                      !fixState.gadget_1_code &&
                      (!fixState.class_code || validFixGadgets.length === 0)
                    }
                    disabledPlaceholder={
                      !fixState.class_code
                        ? "Select Class first"
                        : "No gadgets for this Class"
                    }
                    searchPlaceholder="Search gadget..."
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-300">Gadget 2</span>
                    {fixUniversalGadgets && (
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Universal gadgets unlocked
                      </span>
                    )}
                  </div>
                  <SearchableSelect
                    name="gadget_2_code"
                    value={fixState.gadget_2_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, gadget_2_code: val })
                    }
                    options={validGadgetOptions}
                    mismatchOption={getFixMismatch(
                      fixState.gadget_2_code,
                      new Set(validFixGadgets.map((g) => g.code)),
                      snapshot.gadgets
                    )}
                    placeholder="— None —"
                    disabled={
                      !fixState.gadget_2_code &&
                      (!fixState.class_code || validFixGadgets.length === 0)
                    }
                    disabledPlaceholder={
                      !fixState.class_code
                        ? "Select Class first"
                        : "No gadgets for this Class"
                    }
                    searchPlaceholder="Search gadget..."
                  />
                </div>
              </div>
            )}

            {(fixState.item.table === "weapon" ||
              fixState.item.table === "gadget") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="block font-medium text-zinc-300">
                    Manufacturer
                  </span>
                  <SearchableSelect
                    name="manufacturer_code"
                    value={fixState.manufacturer_code}
                    onChange={(val) =>
                      setFixState({ ...fixState, manufacturer_code: val })
                    }
                    options={manufacturerOptions}
                    searchPlaceholder="Search manufacturer..."
                  />
                </div>

                {fixState.item.table === "gadget" && (
                  <div className="space-y-1">
                    <span className="block font-medium text-zinc-300">
                      Class
                    </span>
                    <SearchableSelect
                      name="class_code"
                      value={fixState.class_code}
                      onChange={(val) =>
                        setFixState({ ...fixState, class_code: val })
                      }
                      options={classOptions}
                      placeholder="— All / General —"
                      searchPlaceholder="Search class..."
                    />
                  </div>
                )}
              </div>
            )}

            {fixState.item.table === "manufacturer" && (
              <div className="block space-y-1">
                <span className="block font-medium text-zinc-300">Country</span>
                <SearchableSelect
                  name="country_code"
                  value={fixState.country_code}
                  onChange={(val) =>
                    setFixState({ ...fixState, country_code: val })
                  }
                  options={countryOptions}
                  searchPlaceholder="Search country..."
                />
              </div>
            )}

            {(fixState.item.table === "faction_group" ||
              fixState.item.table === "rank_level") && (
              <div className="block space-y-1">
                <span className="block font-medium text-zinc-300">Faction</span>
                <SearchableSelect
                  name="faction_code"
                  value={fixState.faction_code}
                  onChange={(val) =>
                    setFixState({ ...fixState, faction_code: val })
                  }
                  options={factionOptions}
                  searchPlaceholder="Search faction..."
                />
              </div>
            )}

            {fixState.item.table === "sub_group" && (
              <div className="block space-y-1">
                <span className="block font-medium text-zinc-300">Group</span>
                <SearchableSelect
                  name="group_code"
                  value={fixState.group_code}
                  onChange={(val) =>
                    setFixState({ ...fixState, group_code: val })
                  }
                  options={allGroupOptions}
                  searchPlaceholder="Search group..."
                />
              </div>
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
