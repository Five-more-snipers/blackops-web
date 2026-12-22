"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  deletePersonnelAction,
  savePersonnelAction,
} from "@/lib/actions";
import { suggestPersonnelCode } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { ClassBadge } from "@/components/ui/ClassBadge";
import {
  resolvePersonnelColors,
  TriColorBar,
} from "@/components/ui/TriColorBar";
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
import type {
  ClassType,
  Country,
  Faction,
  FactionGroup,
  Gadget,
  PersonnelView,
  RankLevel,
  SubGroup,
  Weapon,
} from "@/types/database";

interface PersonnelClientProps {
  personnel: PersonnelView[];
  countries: Country[];
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
  classTypes: ClassType[];
  weapons: Weapon[];
  gadgets: Gadget[];
}

interface PersonnelFormState {
  code: string;
  full_name: string;
  nickname: string;
  country_code: string;
  faction_code: string;
  group_code: string;
  sub_group_code: string;
  rank_code: string;
  class_code: string;
  weapon_1_code: string;
  weapon_2_code: string;
  gadget_1_code: string;
  gadget_2_code: string;
  description: string;
}

function emptyForm(existingCodes: string[]): PersonnelFormState {
  return {
    code: suggestPersonnelCode(existingCodes),
    full_name: "",
    nickname: "",
    country_code: "",
    faction_code: "",
    group_code: "",
    sub_group_code: "",
    rank_code: "",
    class_code: "",
    weapon_1_code: "",
    weapon_2_code: "",
    gadget_1_code: "",
    gadget_2_code: "",
    description: "",
  };
}

function toFormState(p: PersonnelView): PersonnelFormState {
  return {
    code: p.code,
    full_name: p.full_name,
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
  };
}

export function PersonnelClient({
  personnel,
  countries,
  factions,
  factionGroups,
  subGroups,
  rankLevels,
  classTypes,
  weapons,
  gadgets,
}: PersonnelClientProps) {
  const router = useRouter();
  const { isAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [factionFilter, setFactionFilter] = useState("");
  const [subGroupFilter, setSubGroupFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");

  const [dossierTarget, setDossierTarget] = useState<PersonnelView | null>(
    null
  );
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<PersonnelFormState>(() =>
    emptyForm(personnel.map((p) => p.code))
  );
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PersonnelView | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return personnel.filter((p) => {
      if (factionFilter && p.faction_code !== factionFilter) return false;
      if (subGroupFilter && p.sub_group_code !== subGroupFilter) return false;
      if (classFilter && p.class_code !== classFilter) return false;
      if (!q) return true;

      const haystack = [
        p.code,
        p.full_name,
        p.nickname ?? "",
        p.faction?.name ?? "",
        p.sub_group?.name ?? "",
        p.rank?.name ?? "",
        p.description ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [personnel, search, factionFilter, subGroupFilter, classFilter]);

  const selectedClass = useMemo(
    () => classTypes.find((c) => c.code === form.class_code) ?? null,
    [classTypes, form.class_code]
  );
  const universalGadgets = isUniversalGadgetClass(selectedClass);

  const validGroups = useMemo(
    () => getValidGroupsForFaction(factionGroups, form.faction_code),
    [factionGroups, form.faction_code]
  );
  const validSubGroups = useMemo(
    () => getValidSubGroupsForGroup(subGroups, form.group_code),
    [subGroups, form.group_code]
  );
  const validRanks = useMemo(
    () => getValidRanksForFaction(rankLevels, form.faction_code),
    [rankLevels, form.faction_code]
  );
  const validGadgets = useMemo(
    () => getValidGadgetsForClass(gadgets, classTypes, form.class_code),
    [gadgets, classTypes, form.class_code]
  );

  const groupMismatch: SearchableOption | null = useMemo(() => {
    if (!form.group_code) return null;
    if (validGroups.some((g) => g.code === form.group_code)) return null;
    const raw = factionGroups.find((g) => g.code === form.group_code);
    return raw
      ? { value: raw.code, label: raw.name, sublabel: raw.code }
      : { value: form.group_code, label: form.group_code, sublabel: form.group_code };
  }, [factionGroups, validGroups, form.group_code]);

  const subGroupMismatch: SearchableOption | null = useMemo(() => {
    if (!form.sub_group_code) return null;
    if (validSubGroups.some((sg) => sg.code === form.sub_group_code)) return null;
    const raw = subGroups.find((sg) => sg.code === form.sub_group_code);
    return raw
      ? { value: raw.code, label: raw.name, sublabel: raw.code }
      : { value: form.sub_group_code, label: form.sub_group_code, sublabel: form.sub_group_code };
  }, [subGroups, validSubGroups, form.sub_group_code]);

  const rankMismatch: SearchableOption | null = useMemo(() => {
    if (!form.rank_code) return null;
    if (validRanks.some((r) => r.code === form.rank_code)) return null;
    const raw = rankLevels.find((r) => r.code === form.rank_code);
    return raw
      ? { value: raw.code, label: raw.name, sublabel: raw.code }
      : { value: form.rank_code, label: form.rank_code, sublabel: form.rank_code };
  }, [rankLevels, validRanks, form.rank_code]);

  const getGadgetMismatch = (code: string): SearchableOption | null => {
    if (!code) return null;
    if (validGadgets.some((g) => g.code === code)) return null;
    const raw = gadgets.find((g) => g.code === code);
    return raw
      ? { value: raw.code, label: raw.name, sublabel: raw.code }
      : { value: code, label: code, sublabel: code };
  };

  const countryOptions: SearchableOption[] = useMemo(
    () => countries.map((c) => ({ value: c.code, label: c.name, sublabel: c.code })),
    [countries]
  );
  const factionOptions: SearchableOption[] = useMemo(
    () =>
      factions.map((f) => ({
        value: f.code,
        label: f.name,
        sublabel: f.code,
        badgeColor: f.primary_color,
      })),
    [factions]
  );
  const groupOptions: SearchableOption[] = useMemo(
    () =>
      validGroups.map((g) => ({
        value: g.code,
        label: g.name,
        sublabel: g.code,
        badgeColor: g.primary_color,
      })),
    [validGroups]
  );
  const subGroupOptions: SearchableOption[] = useMemo(
    () =>
      validSubGroups.map((sg) => ({
        value: sg.code,
        label: sg.name,
        sublabel: sg.code,
        badgeColor: sg.primary_color,
      })),
    [validSubGroups]
  );
  const rankOptions: SearchableOption[] = useMemo(
    () => validRanks.map((r) => ({ value: r.code, label: r.name, sublabel: r.code })),
    [validRanks]
  );
  const classOptions: SearchableOption[] = useMemo(
    () =>
      classTypes.map((c) => ({
        value: c.code,
        label: c.name,
        sublabel: isUniversalGadgetClass(c) ? `${c.code} • Universal` : c.code,
        badgeColor: c.color,
      })),
    [classTypes]
  );
  const weaponOptions: SearchableOption[] = useMemo(
    () => weapons.map((w) => ({ value: w.code, label: w.name, sublabel: w.code })),
    [weapons]
  );
  const gadgetOptions: SearchableOption[] = useMemo(
    () =>
      validGadgets.map((g) => {
        const gClass = g.class_code
          ? classTypes.find((c) => c.code === g.class_code)
          : null;
        return {
          value: g.code,
          label: g.name,
          sublabel: gClass ? `${g.code} • ${gClass.name}` : g.code,
          badgeColor: gClass?.color,
        };
      }),
    [validGadgets, classTypes]
  );

  const openCreate = () => {
    setForm(emptyForm(personnel.map((p) => p.code)));
    setFormMode("create");
  };

  const openEdit = (person: PersonnelView) => {
    setForm(toFormState(person));
    setFormMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMode) return;

    setSubmitting(true);
    const res = await savePersonnelAction(formMode, form);
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to save personnel record.");
      return;
    }

    toast.success(
      formMode === "create"
        ? `Personnel ${form.code} added.`
        : `Personnel ${form.code} updated.`
    );
    setFormMode(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deletePersonnelAction(deleteTarget.code);
    setDeleting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete personnel record.");
      return;
    }

    toast.success(`Personnel ${deleteTarget.code} deleted.`);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Personnel Registry
          </h1>
          <p className="text-xs text-zinc-400">
            Showing {filtered.length} of {personnel.length} active personnel.
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add Personnel
          </button>
        ) : (
          <Link
            href="/login?next=/personnel"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 sm:self-auto"
          >
            <Lock className="h-3.5 w-3.5" />
            Sign in to Edit
          </Link>
        )}
      </div>

      <div className="grid gap-2.5 rounded-xl border border-zinc-800/80 bg-[#111216] p-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, nickname..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        <select
          value={factionFilter}
          onChange={(e) => setFactionFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Factions</option>
          {factions.map((f) => (
            <option key={f.code} value={f.code}>
              {f.name} ({f.code})
            </option>
          ))}
        </select>

        <select
          value={subGroupFilter}
          onChange={(e) => setSubGroupFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Sub-Groups</option>
          {subGroups.map((sg) => (
            <option key={sg.code} value={sg.code}>
              {sg.name} ({sg.code})
            </option>
          ))}
        </select>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
        >
          <option value="">All Classes</option>
          {classTypes.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-zinc-800/90 bg-[#111216] px-4 py-10 text-center text-sm text-zinc-500">
          No personnel match the current filters.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const colors = resolvePersonnelColors(p);
            return (
              <div
                key={p.code}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216] transition hover:border-zinc-700"
              >
                <div>
                  <TriColorBar
                    primary={colors.primary}
                    secondary={colors.secondary}
                    tertiary={colors.tertiary}
                  />

                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-medium text-amber-400">
                          {p.code}
                        </div>
                        <h3 className="truncate text-sm font-semibold text-zinc-100">
                          {p.full_name}
                        </h3>
                        <div className="truncate text-[11px] text-zinc-400">
                          {p.nickname ? `"${p.nickname}"` : "No Callsign"}
                          {p.country ? ` • ${p.country.name}` : ""}
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit Personnel"
                            className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-amber-500/40 hover:text-amber-300"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete Personnel"
                            className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <ClassBadge classType={p.class_type} />
                      {p.faction && (
                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-zinc-300">
                          {p.faction.name}
                        </span>
                      )}
                      {(p.sub_group || p.group) && (
                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-zinc-200">
                          {p.sub_group?.name ?? p.group?.name}
                        </span>
                      )}
                      {p.rank && (
                        <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-zinc-400">
                          {p.rank.name}
                        </span>
                      )}
                    </div>

                    <div className="rounded-lg border border-zinc-800/70 bg-zinc-950/60 px-2.5 py-2 font-mono text-[11px] text-zinc-400 space-y-0.5">
                      <div className="truncate">
                        W1: {p.weapon_1?.name ?? "—"} • W2:{" "}
                        {p.weapon_2?.name ?? "—"}
                      </div>
                      <div className="truncate">
                        G1: {p.gadget_1?.name ?? "—"} • G2:{" "}
                        {p.gadget_2?.name ?? "—"}
                      </div>
                    </div>

                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {p.description ?? "No dossier notes available."}
                    </p>
                  </div>
                </div>

                <div className="border-t border-zinc-800/70 bg-zinc-950/40 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setDossierTarget(p)}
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

      {/* Dossier Modal */}
      <Modal
        open={Boolean(dossierTarget)}
        onClose={() => setDossierTarget(null)}
        title={dossierTarget?.full_name ?? "Dossier"}
        subtitle={
          dossierTarget
            ? `${dossierTarget.code}${
                dossierTarget.nickname ? ` • "${dossierTarget.nickname}"` : ""
              }`
            : undefined
        }
        accentPrimary={
          dossierTarget ? resolvePersonnelColors(dossierTarget).primary : undefined
        }
        accentSecondary={
          dossierTarget
            ? resolvePersonnelColors(dossierTarget).secondary
            : undefined
        }
        accentTertiary={
          dossierTarget
            ? resolvePersonnelColors(dossierTarget).tertiary
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {dossierTarget && (
          <div className="space-y-5 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Affiliation &amp; Structure
                </div>
                <div>
                  <span className="text-zinc-400">Country: </span>
                  <span className="text-zinc-100">
                    {dossierTarget.country?.name ?? "—"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">Faction: </span>
                  <span className="text-zinc-100">
                    {dossierTarget.faction?.name ?? "—"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">Group: </span>
                  <span className="text-zinc-100">
                    {dossierTarget.group?.name ?? "—"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">Sub-Group: </span>
                  <span className="text-zinc-100">
                    {dossierTarget.sub_group?.name ?? "—"}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Operational Status
                </div>
                <div>
                  <span className="text-zinc-400">Rank: </span>
                  <span className="text-zinc-100">
                    {dossierTarget.rank?.name ?? "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Class: </span>
                  {dossierTarget.class_type ? (
                    <ClassBadge classType={dossierTarget.class_type} />
                  ) : (
                    <span className="text-zinc-100">—</span>
                  )}
                </div>
                <div>
                  <span className="text-zinc-400">Registered: </span>
                  <span className="font-mono text-zinc-300">
                    {new Date(dossierTarget.created_at).toLocaleString("en-US")}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Weapons
                </div>
                <div className="mt-2 space-y-1.5">
                  <div>
                    <span className="font-mono text-zinc-500">[W1] </span>
                    <span className="text-zinc-100">
                      {dossierTarget.weapon_1?.name ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-zinc-500">[W2] </span>
                    <span className="text-zinc-100">
                      {dossierTarget.weapon_2?.name ?? "—"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Gadgets
                </div>
                <div className="mt-2 space-y-1.5">
                  <div>
                    <span className="font-mono text-zinc-500">[G1] </span>
                    <span className="text-zinc-100">
                      {dossierTarget.gadget_1?.name ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-zinc-500">[G2] </span>
                    <span className="text-zinc-100">
                      {dossierTarget.gadget_2?.name ?? "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Biography &amp; Field Notes
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                {dossierTarget.description ?? "No dossier notes available."}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        open={formMode !== null}
        onClose={() => !submitting && setFormMode(null)}
        title={
          formMode === "create"
            ? "Add New Personnel"
            : `Edit Personnel: ${form.code}`
        }
        subtitle="All changes are saved directly to Supabase Postgres"
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Code *</span>
              <input
                required
                readOnly={formMode === "edit"}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100 read-only:opacity-60 focus:border-amber-500/60 focus:outline-none"
              />
            </label>

            <label className="space-y-1 sm:col-span-1">
              <span className="font-medium text-zinc-300">Full Name *</span>
              <input
                required
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                placeholder="Operator full name"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Nickname</span>
              <input
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                placeholder="Callsign / alias"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <span className="block font-medium text-zinc-300">Country</span>
              <SearchableSelect
                name="country_code"
                value={form.country_code}
                onChange={(val) => setForm({ ...form, country_code: val })}
                options={countryOptions}
                searchPlaceholder="Search country..."
              />
            </div>

            <div className="space-y-1">
              <span className="block font-medium text-zinc-300">Faction</span>
              <SearchableSelect
                name="faction_code"
                value={form.faction_code}
                onChange={(nextFaction) => {
                  const nextGroups = getValidGroupsForFaction(
                    factionGroups,
                    nextFaction
                  );
                  const keepGroup = nextGroups.some(
                    (g) => g.code === form.group_code
                  );
                  const nextGroupCode = keepGroup ? form.group_code : "";
                  const nextSubGroups = getValidSubGroupsForGroup(
                    subGroups,
                    nextGroupCode
                  );
                  const keepSubGroup = nextSubGroups.some(
                    (sg) => sg.code === form.sub_group_code
                  );
                  const nextRanks = getValidRanksForFaction(
                    rankLevels,
                    nextFaction
                  );
                  const keepRank = nextRanks.some(
                    (r) => r.code === form.rank_code
                  );
                  setForm({
                    ...form,
                    faction_code: nextFaction,
                    group_code: nextGroupCode,
                    sub_group_code: keepSubGroup ? form.sub_group_code : "",
                    rank_code: keepRank ? form.rank_code : "",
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
                value={form.group_code}
                onChange={(nextGroup) => {
                  const nextSubGroups = getValidSubGroupsForGroup(
                    subGroups,
                    nextGroup
                  );
                  const keepSubGroup = nextSubGroups.some(
                    (sg) => sg.code === form.sub_group_code
                  );
                  setForm({
                    ...form,
                    group_code: nextGroup,
                    sub_group_code: keepSubGroup ? form.sub_group_code : "",
                  });
                }}
                options={groupOptions}
                mismatchOption={groupMismatch}
                disabled={
                  !form.group_code &&
                  (!form.faction_code || validGroups.length === 0)
                }
                disabledPlaceholder={
                  !form.faction_code
                    ? "Select Faction first"
                    : "No groups for this Faction"
                }
                searchPlaceholder="Search group..."
              />
            </div>

            <div className="space-y-1">
              <span className="block font-medium text-zinc-300">Sub-Group</span>
              <SearchableSelect
                name="sub_group_code"
                value={form.sub_group_code}
                onChange={(val) => setForm({ ...form, sub_group_code: val })}
                options={subGroupOptions}
                mismatchOption={subGroupMismatch}
                disabled={
                  !form.sub_group_code &&
                  (!form.group_code || validSubGroups.length === 0)
                }
                disabledPlaceholder={
                  !form.group_code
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
                value={form.rank_code}
                onChange={(val) => setForm({ ...form, rank_code: val })}
                options={rankOptions}
                mismatchOption={rankMismatch}
                disabled={
                  !form.rank_code &&
                  (!form.faction_code || validRanks.length === 0)
                }
                disabledPlaceholder={
                  !form.faction_code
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
                value={form.class_code}
                onChange={(nextClass) => {
                  const g1 = gadgets.find((g) => g.code === form.gadget_1_code);
                  const g2 = gadgets.find((g) => g.code === form.gadget_2_code);
                  const keepG1 = isGadgetValidForClass(
                    g1,
                    classTypes,
                    nextClass
                  );
                  const keepG2 = isGadgetValidForClass(
                    g2,
                    classTypes,
                    nextClass
                  );
                  setForm({
                    ...form,
                    class_code: nextClass,
                    gadget_1_code: keepG1 ? form.gadget_1_code : "",
                    gadget_2_code: keepG2 ? form.gadget_2_code : "",
                  });
                }}
                options={classOptions}
                searchPlaceholder="Search class..."
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="block font-medium text-zinc-300">
                Primary Weapon
              </span>
              <SearchableSelect
                name="weapon_1_code"
                value={form.weapon_1_code}
                onChange={(val) => setForm({ ...form, weapon_1_code: val })}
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
                value={form.weapon_2_code}
                onChange={(val) => setForm({ ...form, weapon_2_code: val })}
                options={weaponOptions}
                placeholder="— None —"
                searchPlaceholder="Search weapon..."
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-zinc-300">Gadget 1</span>
                {universalGadgets && (
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    Universal gadgets unlocked
                  </span>
                )}
              </div>
              <SearchableSelect
                name="gadget_1_code"
                value={form.gadget_1_code}
                onChange={(val) => setForm({ ...form, gadget_1_code: val })}
                options={gadgetOptions}
                mismatchOption={getGadgetMismatch(form.gadget_1_code)}
                placeholder="— None —"
                disabled={
                  !form.gadget_1_code &&
                  (!form.class_code || validGadgets.length === 0)
                }
                disabledPlaceholder={
                  !form.class_code
                    ? "Select Class first"
                    : "No gadgets for this Class"
                }
                searchPlaceholder="Search gadget..."
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-zinc-300">Gadget 2</span>
                {universalGadgets && (
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    Universal gadgets unlocked
                  </span>
                )}
              </div>
              <SearchableSelect
                name="gadget_2_code"
                value={form.gadget_2_code}
                onChange={(val) => setForm({ ...form, gadget_2_code: val })}
                options={gadgetOptions}
                mismatchOption={getGadgetMismatch(form.gadget_2_code)}
                placeholder="— None —"
                disabled={
                  !form.gadget_2_code &&
                  (!form.class_code || validGadgets.length === 0)
                }
                disabledPlaceholder={
                  !form.class_code
                    ? "Select Class first"
                    : "No gadgets for this Class"
                }
                searchPlaceholder="Search gadget..."
              />
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-zinc-300">
              Description / Dossier Lore
            </span>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Background, tactical specialty, field notes..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setFormMode(null)}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
              Save Personnel
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        itemLabel={deleteTarget?.full_name ?? ""}
        itemCode={deleteTarget?.code ?? ""}
      />
    </div>
  );
}
