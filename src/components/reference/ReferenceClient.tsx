"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteReferenceAction,
  saveReferenceAction,
} from "@/lib/actions";
import { cn, suggestNextCode } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import type {
  ClassType,
  Country,
  Faction,
  FactionGroup,
  Manufacturer,
  RankLevel,
  ReferenceTableName,
  SubGroup,
} from "@/types/database";

interface ReferenceClientProps {
  countries: Country[];
  classTypes: ClassType[];
  manufacturers: Manufacturer[];
  factions: Faction[];
  factionGroups: FactionGroup[];
  subGroups: SubGroup[];
  rankLevels: RankLevel[];
}

interface TableMeta {
  key: ReferenceTableName;
  label: string;
  prefix: string;
  pad: number;
  relationField?: "country_code" | "faction_code" | "group_code";
  relationLabel?: string;
  hasColors?: boolean;
}

const TABLE_CONFIGS: TableMeta[] = [
  { key: "country", label: "Countries", prefix: "N", pad: 3 },
  { key: "class_type", label: "Classes", prefix: "C", pad: 3 },
  {
    key: "manufacturer",
    label: "Manufacturers",
    prefix: "M",
    pad: 3,
    relationField: "country_code",
    relationLabel: "Negara",
  },
  { key: "faction", label: "Factions", prefix: "F", pad: 4 },
  {
    key: "faction_group",
    label: "Faction Groups",
    prefix: "G",
    pad: 4,
    relationField: "faction_code",
    relationLabel: "Fraksi",
  },
  {
    key: "sub_group",
    label: "Sub-Groups",
    prefix: "SG",
    pad: 4,
    relationField: "group_code",
    relationLabel: "Group",
    hasColors: true,
  },
  {
    key: "rank_level",
    label: "Ranks",
    prefix: "R",
    pad: 3,
    relationField: "faction_code",
    relationLabel: "Fraksi",
  },
];

interface GenericRow {
  code: string;
  name: string;
  description: string | null;
  country_code?: string | null;
  faction_code?: string | null;
  group_code?: string | null;
  primary_color?: string;
  secondary_color?: string;
}

interface RefFormState {
  code: string;
  name: string;
  relation_code: string;
  primary_color: string;
  secondary_color: string;
  description: string;
}

export function ReferenceClient({
  countries,
  classTypes,
  manufacturers,
  factions,
  factionGroups,
  subGroups,
  rankLevels,
}: ReferenceClientProps) {
  const router = useRouter();
  const [activeTable, setActiveTable] = useState<ReferenceTableName>("country");
  const [search, setSearch] = useState("");

  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<RefFormState>({
    code: "",
    name: "",
    relation_code: "",
    primary_color: "#FBC02D",
    secondary_color: "#212121",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GenericRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const rowsByTable: Record<ReferenceTableName, GenericRow[]> = useMemo(
    () => ({
      country: countries,
      class_type: classTypes,
      manufacturer: manufacturers,
      faction: factions,
      faction_group: factionGroups,
      sub_group: subGroups,
      rank_level: rankLevels,
    }),
    [
      countries,
      classTypes,
      manufacturers,
      factions,
      factionGroups,
      subGroups,
      rankLevels,
    ]
  );

  const activeMeta =
    TABLE_CONFIGS.find((t) => t.key === activeTable) ?? TABLE_CONFIGS[0];
  const currentRows = rowsByTable[activeTable];

  const relationOptions = useMemo(() => {
    switch (activeMeta.relationField) {
      case "country_code":
        return countries.map((c) => ({ code: c.code, name: c.name }));
      case "faction_code":
        return factions.map((f) => ({ code: f.code, name: f.name }));
      case "group_code":
        return factionGroups.map((g) => ({ code: g.code, name: g.name }));
      default:
        return [];
    }
  }, [activeMeta.relationField, countries, factions, factionGroups]);

  const relationNameMap = useMemo(
    () => new Map(relationOptions.map((o) => [o.code, o.name])),
    [relationOptions]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return currentRows;
    return currentRows.filter((row) =>
      [row.code, row.name, row.description ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [currentRows, search]);

  const openCreate = () => {
    setForm({
      code: suggestNextCode(
        activeMeta.prefix,
        currentRows.map((r) => r.code),
        activeMeta.pad
      ),
      name: "",
      relation_code: "",
      primary_color: "#FBC02D",
      secondary_color: "#212121",
      description: "",
    });
    setFormMode("create");
  };

  const openEdit = (row: GenericRow) => {
    const relVal = activeMeta.relationField
      ? (row[activeMeta.relationField] ?? "")
      : "";
    setForm({
      code: row.code,
      name: row.name,
      relation_code: relVal,
      primary_color: row.primary_color ?? "#FBC02D",
      secondary_color: row.secondary_color ?? "#212121",
      description: row.description ?? "",
    });
    setFormMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMode) return;

    const payload: Record<string, string> = {
      code: form.code,
      name: form.name,
      description: form.description,
    };

    if (activeMeta.relationField) {
      payload[activeMeta.relationField] = form.relation_code;
    }
    if (activeMeta.hasColors) {
      payload.primary_color = form.primary_color;
      payload.secondary_color = form.secondary_color;
    }

    setSubmitting(true);
    const res = await saveReferenceAction(activeTable, formMode, payload);
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Gagal menyimpan data master.");
      return;
    }

    toast.success(`${activeMeta.label} (${form.code}) berhasil disimpan.`);
    setFormMode(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteReferenceAction(activeTable, deleteTarget.code);
    setDeleting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Gagal menghapus data master.");
      return;
    }

    toast.success(`${deleteTarget.code} berhasil dihapus.`);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Master &amp; Reference Data
          </h1>
          <p className="text-xs text-zinc-400">
            CRUD ringan untuk 7 tabel referensi pendukung Blackops.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Tambah {activeMeta.label}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-800/80 bg-[#111216] p-2">
        {TABLE_CONFIGS.map((cfg) => (
          <button
            key={cfg.key}
            type="button"
            onClick={() => {
              setActiveTable(cfg.key);
              setSearch("");
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition",
              activeTable === cfg.key
                ? "bg-amber-500/20 text-amber-300"
                : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
            )}
          >
            {cfg.label} ({rowsByTable[cfg.key].length})
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Cari di ${activeMeta.label}...`}
          className="w-full rounded-lg border border-zinc-800 bg-[#111216] py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/80 text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama</th>
                {activeMeta.relationLabel && (
                  <th className="px-4 py-3">{activeMeta.relationLabel}</th>
                )}
                {activeMeta.hasColors && <th className="px-4 py-3">Warna</th>}
                <th className="px-4 py-3">Deskripsi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filteredRows.map((row) => {
                const relCode = activeMeta.relationField
                  ? row[activeMeta.relationField]
                  : null;
                return (
                  <tr
                    key={row.code}
                    className="transition hover:bg-zinc-900/50"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-amber-300 whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-zinc-100">
                      {row.name}
                    </td>
                    {activeMeta.relationLabel && (
                      <td className="px-4 py-3 text-zinc-300">
                        {relCode
                          ? `${relationNameMap.get(relCode) ?? relCode} (${relCode})`
                          : "—"}
                      </td>
                    )}
                    {activeMeta.hasColors && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 font-mono text-[11px] text-zinc-300">
                          <span
                            className="inline-block h-4 w-4 rounded border border-zinc-700"
                            style={{ backgroundColor: row.primary_color }}
                          />
                          <span>{row.primary_color}</span>
                          <span
                            className="inline-block h-4 w-4 rounded border border-zinc-700"
                            style={{ backgroundColor: row.secondary_color }}
                          />
                          <span>{row.secondary_color}</span>
                        </div>
                      </td>
                    )}
                    <td className="max-w-md px-4 py-3 text-zinc-400">
                      <p className="line-clamp-2">{row.description ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          title="Edit"
                          className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 transition hover:text-amber-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          title="Hapus"
                          className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 transition hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={formMode !== null}
        onClose={() => !submitting && setFormMode(null)}
        title={`${formMode === "create" ? "Tambah" : "Edit"} ${activeMeta.label}`}
        subtitle={form.code}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Kode *</span>
              <input
                required
                readOnly={formMode === "edit"}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100 read-only:opacity-60 focus:border-amber-500/60 focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Nama *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              />
            </label>
          </div>

          {activeMeta.relationLabel && (
            <label className="block space-y-1">
              <span className="font-medium text-zinc-300">
                {activeMeta.relationLabel}
              </span>
              <select
                value={form.relation_code}
                onChange={(e) =>
                  setForm({ ...form, relation_code: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              >
                <option value="">— Tidak dipilih —</option>
                {relationOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.name} ({opt.code})
                  </option>
                ))}
              </select>
            </label>
          )}

          {activeMeta.hasColors && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-medium text-zinc-300">
                  Primary Color *
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.primary_color}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        primary_color: e.target.value.toUpperCase(),
                      })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-zinc-800 bg-zinc-950 p-1"
                  />
                  <input
                    required
                    value={form.primary_color}
                    onChange={(e) =>
                      setForm({ ...form, primary_color: e.target.value })
                    }
                    placeholder="#FBC02D"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-zinc-300">
                  Secondary Color *
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.secondary_color}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        secondary_color: e.target.value.toUpperCase(),
                      })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-zinc-800 bg-zinc-950 p-1"
                  />
                  <input
                    required
                    value={form.secondary_color}
                    onChange={(e) =>
                      setForm({ ...form, secondary_color: e.target.value })
                    }
                    placeholder="#212121"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </div>
              </label>
            </div>
          )}

          <label className="block space-y-1">
            <span className="font-medium text-zinc-300">Deskripsi</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setFormMode(null)}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 font-medium text-zinc-200 hover:bg-zinc-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        itemLabel={deleteTarget?.name ?? ""}
        itemCode={deleteTarget?.code ?? ""}
        warningText="Jika data referensi ini masih dirujuk oleh tabel lain, penghapusan akan ditolak oleh FK Postgres."
      />
    </div>
  );
}
