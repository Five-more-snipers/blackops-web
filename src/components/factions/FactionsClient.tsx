"use client";

import { useMemo, useState } from "react";
import {
  Award,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Shield,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { ClassBadge } from "@/components/ui/ClassBadge";
import { TriColorBar, TriColorSwatches } from "@/components/ui/TriColorBar";
import type {
  ClassType,
  Faction,
  FactionGroup,
  RankLevel,
  SubGroup,
} from "@/types/database";

interface PersonnelRef {
  code: string;
  full_name: string;
  nickname: string | null;
  faction_code: string | null;
  group_code: string | null;
  sub_group_code: string | null;
  class_code: string | null;
}

interface FactionsClientProps {
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  classTypes: ClassType[];
  personnelRefs: PersonnelRef[];
}

function isLongDescription(text: string | null | undefined): boolean {
  if (!text) return false;
  return text.length > 130 || text.includes("\n");
}

export function FactionsClient({
  factions,
  factionGroups,
  subGroups,
  rankLevels,
  classTypes,
  personnelRefs,
}: FactionsClientProps) {
  const [tab, setTab] = useState<"hierarchy" | "ranks">("hierarchy");
  const [factionFilter, setFactionFilter] = useState("");

  const [expandedFactions, setExpandedFactions] = useState<Set<string>>(
    () => new Set()
  );
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set()
  );
  const [expandedSubGroups, setExpandedSubGroups] = useState<Set<string>>(
    () => new Set()
  );
  const [rankDetailTarget, setRankDetailTarget] = useState<RankLevel | null>(
    null
  );

  const toggleSet = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    code: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const classMap = useMemo(
    () => new Map(classTypes.map((c) => [c.code, c])),
    [classTypes]
  );

  const counts = useMemo(() => {
    const byFaction = new Map<string, number>();
    const byGroup = new Map<string, number>();
    const bySubGroup = new Map<string, PersonnelRef[]>();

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
        const list = bySubGroup.get(p.sub_group_code) ?? [];
        list.push(p);
        bySubGroup.set(p.sub_group_code, list);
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
            {factions.length} factions • {factionGroups.length} groups •{" "}
            {subGroups.length} sub-groups • {rankLevels.length} ranks
          </p>
        </div>

        <select
          value={factionFilter}
          onChange={(e) => setFactionFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-[#111216] px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Factions</option>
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
          Unit Hierarchy ({visibleFactions.length})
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
            const isFactionExpanded = expandedFactions.has(faction.code);
            const factionHasMore = isLongDescription(faction.description);

            return (
              <section
                key={faction.code}
                className="overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216]"
              >
                <TriColorBar
                  primary={faction.primary_color}
                  secondary={faction.secondary_color}
                  tertiary={faction.tertiary_color}
                />
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800/70 pb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Shield className="h-4 w-4 shrink-0 text-amber-400" />
                        <h2 className="text-base font-semibold text-zinc-100">
                          {faction.name}
                        </h2>
                        <span className="font-mono text-xs text-zinc-500">
                          {faction.code}
                        </span>
                        <TriColorSwatches
                          primary={faction.primary_color}
                          secondary={faction.secondary_color}
                          tertiary={faction.tertiary_color}
                          showHex
                        />
                      </div>
                      {faction.description && (
                        <div className="mt-1.5 space-y-1">
                          <p
                            className={cn(
                              "whitespace-pre-line text-xs leading-relaxed text-zinc-400",
                              !isFactionExpanded && "line-clamp-3"
                            )}
                          >
                            {faction.description}
                          </p>
                          {factionHasMore && (
                            <button
                              type="button"
                              onClick={() =>
                                toggleSet(setExpandedFactions, faction.code)
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                            >
                              {isFactionExpanded ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" />
                                  Show Less
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" />
                                  Read More
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300">
                      <Users className="h-3 w-3 text-amber-400" />
                      {factionOps} personnel
                    </span>
                  </div>

                  {groups.length === 0 ? (
                    <p className="mt-3 text-xs text-zinc-500">
                      No groups registered under this faction yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {groups.map((group) => {
                        const unitSubGroups = subGroups.filter(
                          (sg) => sg.group_code === group.code
                        );
                        const groupOps = counts.byGroup.get(group.code) ?? 0;
                        const isGroupExpanded = expandedGroups.has(group.code);
                        const groupHasMore = isLongDescription(
                          group.description
                        );

                        return (
                          <div
                            key={group.code}
                            className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60"
                          >
                            <TriColorBar
                              primary={group.primary_color}
                              secondary={group.secondary_color}
                              tertiary={group.tertiary_color}
                              heightClass="h-1"
                            />
                            <div className="p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-cyan-400">
                                    {group.code}
                                  </span>
                                  <span className="text-sm font-semibold text-zinc-100">
                                    {group.name}
                                  </span>
                                  <TriColorSwatches
                                    primary={group.primary_color}
                                    secondary={group.secondary_color}
                                    tertiary={group.tertiary_color}
                                    showHex
                                  />
                                </div>
                                <span className="font-mono text-xs text-zinc-400">
                                  {groupOps} ops • {unitSubGroups.length}{" "}
                                  sub-groups
                                </span>
                              </div>

                              {group.description && (
                                <div className="mt-1.5 space-y-1">
                                  <p
                                    className={cn(
                                      "whitespace-pre-line text-xs leading-relaxed text-zinc-400",
                                      !isGroupExpanded && "line-clamp-3"
                                    )}
                                  >
                                    {group.description}
                                  </p>
                                  {groupHasMore && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleSet(setExpandedGroups, group.code)
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                                    >
                                      {isGroupExpanded ? (
                                        <>
                                          <ChevronUp className="h-3.5 w-3.5" />
                                          Show Less
                                        </>
                                      ) : (
                                        <>
                                          <ChevronDown className="h-3.5 w-3.5" />
                                          Read More
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              )}

                              {unitSubGroups.length > 0 && (
                                <div className="mt-3 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                  {unitSubGroups.map((sg) => {
                                    const sgMembers =
                                      counts.bySubGroup.get(sg.code) ?? [];
                                    const isSgExpanded = expandedSubGroups.has(
                                      sg.code
                                    );

                                    return (
                                      <div
                                        key={sg.code}
                                        className="flex flex-col justify-between overflow-hidden rounded-lg border border-zinc-800 bg-[#111216] transition hover:border-zinc-700"
                                      >
                                        <div>
                                          <TriColorBar
                                            primary={sg.primary_color}
                                            secondary={sg.secondary_color}
                                            tertiary={sg.tertiary_color}
                                          />

                                          <div className="space-y-2 p-3">
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="text-xs font-semibold text-zinc-100">
                                                {sg.name}
                                              </div>
                                              <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                                                {sgMembers.length} ops
                                              </span>
                                            </div>

                                            <div className="font-mono text-[10px] text-zinc-500">
                                              {sg.code} • {sg.primary_color} /{" "}
                                              {sg.secondary_color} /{" "}
                                              {sg.tertiary_color}
                                            </div>

                                            <p
                                              className={cn(
                                                "whitespace-pre-line text-xs leading-relaxed text-zinc-400",
                                                !isSgExpanded && "line-clamp-3"
                                              )}
                                            >
                                              {sg.description ??
                                                "No sub-group description."}
                                            </p>

                                            {isSgExpanded && (
                                              <div className="mt-2.5 space-y-1.5 border-t border-zinc-800/80 pt-2.5">
                                                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                                                  Assigned Personnel (
                                                  {sgMembers.length})
                                                </div>
                                                {sgMembers.length === 0 ? (
                                                  <p className="text-[11px] text-zinc-500">
                                                    No personnel assigned yet.
                                                  </p>
                                                ) : (
                                                  <div className="space-y-1.5">
                                                    {sgMembers.map((member) => {
                                                      const ct =
                                                        member.class_code
                                                          ? classMap.get(
                                                              member.class_code
                                                            )
                                                          : null;
                                                      return (
                                                        <div
                                                          key={member.code}
                                                          className="flex items-center justify-between gap-2 rounded border border-zinc-800/70 bg-zinc-950/70 px-2 py-1.5"
                                                        >
                                                          <div className="min-w-0">
                                                            <div className="truncate text-[11px] font-medium text-zinc-200">
                                                              {member.full_name}
                                                            </div>
                                                            <div className="truncate font-mono text-[10px] text-zinc-500">
                                                              {member.code}
                                                              {member.nickname
                                                                ? ` • "${member.nickname}"`
                                                                : ""}
                                                            </div>
                                                          </div>
                                                          {ct && (
                                                            <ClassBadge
                                                              classType={ct}
                                                            />
                                                          )}
                                                        </div>
                                                      );
                                                    })}
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        <div className="border-t border-zinc-800/70 bg-zinc-950/40 px-3 py-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleSet(
                                                setExpandedSubGroups,
                                                sg.code
                                              )
                                            }
                                            className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                                          >
                                            {isSgExpanded ? (
                                              <>
                                                <ChevronUp className="h-3.5 w-3.5" />
                                                Show Less
                                              </>
                                            ) : (
                                              <>
                                                <ChevronDown className="h-3.5 w-3.5" />
                                                Read More
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRanks.map((rank) => {
            const faction = rank.faction_code
              ? factionMap.get(rank.faction_code)
              : null;
            return (
              <div
                key={rank.code}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216] transition hover:border-zinc-700"
              >
                <div>
                  {faction && (
                    <TriColorBar
                      primary={faction.primary_color}
                      secondary={faction.secondary_color}
                      tertiary={faction.tertiary_color}
                      heightClass="h-1"
                    />
                  )}
                  <div className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-amber-400">
                          {rank.code}
                        </div>
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {rank.name}
                        </h3>
                      </div>
                      {faction && (
                        <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                          {faction.name}
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {rank.description ?? "No rank description."}
                    </p>
                  </div>
                </div>

                <div className="border-t border-zinc-800/70 bg-zinc-950/40 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setRankDetailTarget(rank)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Read More
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rank Level Detail Modal */}
      <Modal
        open={rankDetailTarget !== null}
        onClose={() => setRankDetailTarget(null)}
        title={rankDetailTarget?.name ?? "Rank Detail"}
        subtitle={
          rankDetailTarget
            ? `${rankDetailTarget.code}${
                rankDetailTarget.faction_code
                  ? ` • ${
                      factionMap.get(rankDetailTarget.faction_code)?.name ??
                      rankDetailTarget.faction_code
                    }`
                  : ""
              }`
            : undefined
        }
        accentPrimary={
          rankDetailTarget?.faction_code
            ? (factionMap.get(rankDetailTarget.faction_code)?.primary_color ??
              "#f59e0b")
            : "#f59e0b"
        }
        accentSecondary={
          rankDetailTarget?.faction_code
            ? (factionMap.get(rankDetailTarget.faction_code)?.secondary_color ??
              "#27272a")
            : "#27272a"
        }
        accentTertiary={
          rankDetailTarget?.faction_code
            ? factionMap.get(rankDetailTarget.faction_code)?.tertiary_color
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {rankDetailTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Rank Overview &amp; Clearance Lore
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                {rankDetailTarget.description ?? "No rank description."}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
