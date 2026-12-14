"use client";

import { useMemo, useState } from "react";
import { Award, Layers, Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  Faction,
  FactionGroup,
  RankLevel,
  SubGroup,
} from "@/types/database";

interface FactionsClientProps {
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  personnelRefs: Array<{
    code: string;
    faction_code: string | null;
    group_code: string | null;
    sub_group_code: string | null;
  }>;
}

export function FactionsClient({
  factions,
  factionGroups,
  subGroups,
  rankLevels,
  personnelRefs,
}: FactionsClientProps) {
  const [tab, setTab] = useState<"hierarchy" | "ranks">("hierarchy");
  const [factionFilter, setFactionFilter] = useState("");

  const counts = useMemo(() => {
    const byFaction = new Map<string, number>();
    const byGroup = new Map<string, number>();
    const bySubGroup = new Map<string, number>();

    for (const p of personnelRefs) {
      if (p.faction_code) {
        byFaction.set(
          p.faction_code,
          (byFaction.get(p.faction_code) ?? 0) + 1
        );
      }
      if (p.group_code) {
        byGroup.set(p.group_code, (byGroup.get(p.group_code) ?? 0) + 1);
      }
      if (p.sub_group_code) {
        bySubGroup.set(
          p.sub_group_code,
          (bySubGroup.get(p.sub_group_code) ?? 0) + 1
        );
      }
    }
    return { byFaction, byGroup, bySubGroup };
  }, [personnelRefs]);

  const factionMap = useMemo(
    () => new Map(factions.map((f) => [f.code, f])),
    [factions]
  );

  const visibleFactions = useMemo(() => {
    if (!factionFilter) return factions;
    return factions.filter((f) => f.code === factionFilter);
  }, [factions, factionFilter]);

  const visibleRanks = useMemo(() => {
    if (!factionFilter) return rankLevels;
    return rankLevels.filter((r) => r.faction_code === factionFilter);
  }, [rankLevels, factionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Factions, Units &amp; Rank Structure
          </h1>
          <p className="text-xs text-zinc-400">
            {factions.length} fraksi • {factionGroups.length} group •{" "}
            {subGroups.length} sub-group • {rankLevels.length} rank
          </p>
        </div>

        <select
          value={factionFilter}
          onChange={(e) => setFactionFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-[#111216] px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">Semua Fraksi</option>
          {factions.map((f) => (
            <option key={f.code} value={f.code}>
              {f.name} ({f.code})
            </option>
          ))}
        </select>
      </div>

      <div className="inline-flex rounded-lg border border-zinc-800 bg-[#111216] p-1">
        <button
          type="button"
          onClick={() => setTab("hierarchy")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
            tab === "hierarchy"
              ? "bg-amber-500/20 text-amber-300"
              : "text-zinc-400 hover:text-zinc-100"
          )}
        >
          <Layers className="h-3.5 w-3.5" />
          Hierarki Unit ({visibleFactions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("ranks")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
            tab === "ranks"
              ? "bg-amber-500/20 text-amber-300"
              : "text-zinc-400 hover:text-zinc-100"
          )}
        >
          <Award className="h-3.5 w-3.5" />
          Rank Levels ({visibleRanks.length})
        </button>
      </div>

      {tab === "hierarchy" ? (
        <div className="space-y-4">
          {visibleFactions.map((faction) => {
            const groups = factionGroups.filter(
              (g) => g.faction_code === faction.code
            );
            const factionOps = counts.byFaction.get(faction.code) ?? 0;

            return (
              <section
                key={faction.code}
                className="rounded-xl border border-zinc-800/90 bg-[#111216] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800/70 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-amber-400" />
                      <h2 className="text-base font-semibold text-zinc-100">
                        {faction.name}
                      </h2>
                      <span className="font-mono text-xs text-zinc-500">
                        {faction.code}
                      </span>
                    </div>
                    {faction.description && (
                      <p className="mt-1 text-xs text-zinc-400">
                        {faction.description}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300">
                    <Users className="h-3 w-3 text-amber-400" />
                    {factionOps} personel
                  </span>
                </div>

                {groups.length === 0 ? (
                  <p className="mt-3 text-xs text-zinc-500">
                    Belum ada group terdaftar di bawah fraksi ini.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {groups.map((group) => {
                      const unitSubGroups = subGroups.filter(
                        (sg) => sg.group_code === group.code
                      );
                      const groupOps = counts.byGroup.get(group.code) ?? 0;

                      return (
                        <div
                          key={group.code}
                          className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono text-xs text-cyan-400">
                                {group.code}
                              </span>{" "}
                              <span className="text-sm font-semibold text-zinc-100">
                                {group.name}
                              </span>
                            </div>
                            <span className="font-mono text-xs text-zinc-400">
                              {groupOps} ops • {unitSubGroups.length} sub-group
                            </span>
                          </div>
                          {group.description && (
                            <p className="mt-1 text-xs text-zinc-400">
                              {group.description}
                            </p>
                          )}

                          {unitSubGroups.length > 0 && (
                            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {unitSubGroups.map((sg) => {
                                const sgOps =
                                  counts.bySubGroup.get(sg.code) ?? 0;
                                return (
                                  <div
                                    key={sg.code}
                                    className="overflow-hidden rounded-lg border border-zinc-800 bg-[#111216]"
                                  >
                                    <div className="flex h-1.5 w-full">
                                      <div
                                        className="flex-1"
                                        style={{
                                          backgroundColor: sg.primary_color,
                                        }}
                                      />
                                      <div
                                        className="flex-1"
                                        style={{
                                          backgroundColor: sg.secondary_color,
                                        }}
                                      />
                                    </div>
                                    <div className="space-y-1.5 p-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="font-semibold text-xs text-zinc-100">
                                          {sg.name}
                                        </div>
                                        <span className="font-mono text-[11px] text-zinc-400">
                                          {sgOps} ops
                                        </span>
                                      </div>
                                      <div className="font-mono text-[10px] text-zinc-500">
                                        {sg.code} • {sg.primary_color} /{" "}
                                        {sg.secondary_color}
                                      </div>
                                      {sg.description && (
                                        <p className="line-clamp-4 whitespace-pre-line text-[11px] leading-relaxed text-zinc-400">
                                          {sg.description}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleRanks.map((rank) => {
            const faction = rank.faction_code
              ? factionMap.get(rank.faction_code)
              : null;
            return (
              <div
                key={rank.code}
                className="rounded-xl border border-zinc-800/90 bg-[#111216] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs text-amber-400">
                      {rank.code}
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {rank.name}
                    </h3>
                  </div>
                  {faction && (
                    <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                      {faction.name}
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-400">
                  {rank.description ?? "Tidak ada deskripsi rank."}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
