"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crosshair,
  Eye,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteGadgetAction,
  deleteWeaponAction,
  saveGadgetAction,
  saveWeaponAction,
} from "@/lib/actions";
import { cn, suggestNextCode } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { ClassBadge } from "@/components/ui/ClassBadge";
import { useAuth } from "@/components/auth/AuthProvider";
import type {
  ClassType,
  Country,
  GadgetView,
  Manufacturer,
  WeaponView,
} from "@/types/database";

interface ArsenalClientProps {
  weapons: WeaponView[];
  gadgets: GadgetView[];
  manufacturers: Manufacturer[];
  countries: Country[];
  classTypes: ClassType[];
}

type ArsenalTab = "weapon" | "gadget";

interface ArsenalFormState {
  code: string;
  name: string;
  manufacturer_code: string;
  class_code: string;
  description: string;
}

export function ArsenalClient({
  weapons,
  gadgets,
  manufacturers,
  countries,
  classTypes,
}: ArsenalClientProps) {
  const router = useRouter();
  const { isAdmin } = useAuth();

  const [tab, setTab] = useState<ArsenalTab>("weapon");
  const [search, setSearch] = useState("");
  const [manufacturerFilter, setManufacturerFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");

  const [detailTarget, setDetailTarget] = useState<
    | { type: "weapon"; item: WeaponView }
    | { type: "gadget"; item: GadgetView }
    | null
  >(null);

  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<ArsenalFormState>({
    code: "",
    name: "",
    manufacturer_code: "",
    class_code: "",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: ArsenalTab;
    code: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const countryMap = useMemo(
    () => new Map(countries.map((c) => [c.code, c])),
    [countries]
  );

  const filteredWeapons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return weapons.filter((w) => {
      if (manufacturerFilter && w.manufacturer_code !== manufacturerFilter)
        return false;
      if (!q) return true;
      return [
        w.code,
        w.name,
        w.manufacturer?.name ?? "",
        w.description ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [weapons, search, manufacturerFilter]);

  const filteredGadgets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gadgets.filter((g) => {
      if (manufacturerFilter && g.manufacturer_code !== manufacturerFilter)
        return false;
      if (classFilter && g.class_code !== classFilter) return false;
      if (!q) return true;
      return [
        g.code,
        g.name,
        g.manufacturer?.name ?? "",
        g.class_type?.name ?? "",
        g.description ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [gadgets, search, manufacturerFilter, classFilter]);

  const openCreate = () => {
    const code =
      tab === "weapon"
        ? suggestNextCode(
            "W",
            weapons.map((w) => w.code),
            4
          )
        : suggestNextCode(
            "GD",
            gadgets.map((g) => g.code),
            3
          );
    setForm({
      code,
      name: "",
      manufacturer_code: "",
      class_code: "",
      description: "",
    });
    setFormMode("create");
  };

  const openEditWeapon = (w: WeaponView) => {
    setTab("weapon");
    setForm({
      code: w.code,
      name: w.name,
      manufacturer_code: w.manufacturer_code ?? "",
      class_code: "",
      description: w.description ?? "",
    });
    setFormMode("edit");
  };

  const openEditGadget = (g: GadgetView) => {
    setTab("gadget");
    setForm({
      code: g.code,
      name: g.name,
      manufacturer_code: g.manufacturer_code ?? "",
      class_code: g.class_code ?? "",
      description: g.description ?? "",
    });
    setFormMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMode) return;

    setSubmitting(true);
    const res =
      tab === "weapon"
        ? await saveWeaponAction(formMode, {
            code: form.code,
            name: form.name,
            manufacturer_code: form.manufacturer_code,
            description: form.description,
          })
        : await saveGadgetAction(formMode, form);
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to save arsenal item.");
      return;
    }

    toast.success(
      `${tab === "weapon" ? "Weapon" : "Gadget"} ${form.code} saved.`
    );
    setFormMode(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res =
      deleteTarget.type === "weapon"
        ? await deleteWeaponAction(deleteTarget.code)
        : await deleteGadgetAction(deleteTarget.code);
    setDeleting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete arsenal item.");
      return;
    }

    toast.success(`${deleteTarget.code} deleted.`);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Arsenal &amp; Tactical Equipment
          </h1>
          <p className="text-xs text-zinc-400">
            {weapons.length} weapons • {gadgets.length} gadgets registered
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add {tab === "weapon" ? "Weapon" : "Gadget"}
          </button>
        ) : (
          <Link
            href="/login?next=/arsenal"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 sm:self-auto"
          >
            <Lock className="h-3.5 w-3.5" />
            Sign in to Edit
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-zinc-800 bg-[#111216] p-1">
          <button
            type="button"
            onClick={() => setTab("weapon")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
              tab === "weapon"
                ? "bg-amber-500/20 text-amber-300"
                : "text-zinc-400 hover:text-zinc-100"
            )}
          >
            <Crosshair className="h-3.5 w-3.5" />
            Weapons ({weapons.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("gadget")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
              tab === "gadget"
                ? "bg-amber-500/20 text-amber-300"
                : "text-zinc-400 hover:text-zinc-100"
            )}
          >
            <Wrench className="h-3.5 w-3.5" />
            Gadgets ({gadgets.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or name..."
              className="rounded-lg border border-zinc-800 bg-[#111216] py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>

          <select
            value={manufacturerFilter}
            onChange={(e) => setManufacturerFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#111216] px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="">All Manufacturers</option>
            {manufacturers.map((m) => (
              <option key={m.code} value={m.code}>
                {m.name} ({m.code})
              </option>
            ))}
          </select>

          {tab === "gadget" && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-zinc-800 bg-[#111216] px-3 py-2 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="">All Classes</option>
              {classTypes.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {tab === "weapon" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWeapons.map((w) => (
            <div
              key={w.code}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216] transition hover:border-zinc-700"
            >
              <div className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-amber-400">
                      {w.code}
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {w.name}
                    </h3>
                  </div>
                  {isAdmin && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => openEditWeapon(w)}
                        title="Edit Weapon"
                        className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:text-amber-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: "weapon",
                            code: w.code,
                            name: w.name,
                          })
                        }
                        title="Delete Weapon"
                        className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="inline-block rounded bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                  {w.manufacturer?.name ?? "Unknown Manufacturer"}
                </div>

                <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                  {w.description ?? "No description."}
                </p>
              </div>

              <div className="border-t border-zinc-800/70 bg-zinc-950/40 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => setDetailTarget({ type: "weapon", item: w })}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Read More
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGadgets.map((g) => {
            const classColor = g.class_type?.color ?? "#3f3f46";
            return (
              <div
                key={g.code}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216] transition hover:border-zinc-700"
              >
                <div>
                  <div
                    className="h-1 w-full"
                    style={{ backgroundColor: classColor }}
                  />
                  <div className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-cyan-400">
                          {g.code}
                        </div>
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {g.name}
                        </h3>
                      </div>
                      {isAdmin && (
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => openEditGadget(g)}
                            title="Edit Gadget"
                            className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:text-amber-300"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "gadget",
                                code: g.code,
                                name: g.name,
                              })
                            }
                            title="Delete Gadget"
                            className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <ClassBadge classType={g.class_type} />
                      <span className="rounded bg-zinc-900 px-2 py-0.5 text-zinc-300">
                        {g.manufacturer?.name ?? "No Manufacturer"}
                      </span>
                    </div>

                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {g.description ?? "No description."}
                    </p>
                  </div>
                </div>

                <div className="border-t border-zinc-800/70 bg-zinc-950/40 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setDetailTarget({ type: "gadget", item: g })}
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

      {/* Arsenal Item Detail Modal */}
      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.item.name ?? "Arsenal Detail"}
        subtitle={
          detailTarget
            ? `${detailTarget.item.code} • ${
                detailTarget.type === "weapon" ? "WEAPON" : "GADGET"
              }`
            : undefined
        }
        accentPrimary={
          detailTarget?.type === "gadget"
            ? (detailTarget.item.class_type?.color ?? "#06b6d4")
            : "#f59e0b"
        }
        accentSecondary="#27272a"
        maxWidthClass="max-w-xl"
      >
        {detailTarget && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Manufacturer
                </div>
                <div className="font-medium text-zinc-100">
                  {detailTarget.item.manufacturer?.name ?? "Unknown"}
                </div>
                {detailTarget.item.manufacturer?.country_code && (
                  <div className="text-[11px] text-zinc-400">
                    Origin:{" "}
                    {countryMap.get(detailTarget.item.manufacturer.country_code)
                      ?.name ?? detailTarget.item.manufacturer.country_code}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Classification
                </div>
                {detailTarget.type === "gadget" ? (
                  <div>
                    {detailTarget.item.class_type ? (
                      <ClassBadge classType={detailTarget.item.class_type} />
                    ) : (
                      <span className="text-zinc-300">General / All Classes</span>
                    )}
                  </div>
                ) : (
                  <div className="text-zinc-200">Firearm / Primary-Secondary</div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Technical Specification &amp; Notes
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                {detailTarget.item.description ?? "No description provided."}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={formMode !== null}
        onClose={() => !submitting && setFormMode(null)}
        title={`${formMode === "create" ? "Add" : "Edit"} ${
          tab === "weapon" ? "Weapon" : "Gadget"
        }`}
        subtitle={form.code}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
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

            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              />
            </label>
          </div>

          <div
            className={cn(
              "grid gap-3",
              tab === "gadget" ? "sm:grid-cols-2" : "grid-cols-1"
            )}
          >
            <label className="space-y-1">
              <span className="font-medium text-zinc-300">Manufacturer</span>
              <select
                value={form.manufacturer_code}
                onChange={(e) =>
                  setForm({ ...form, manufacturer_code: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              >
                <option value="">— Not selected —</option>
                {manufacturers.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name} ({m.code})
                  </option>
                ))}
              </select>
            </label>

            {tab === "gadget" && (
              <label className="space-y-1">
                <span className="font-medium text-zinc-300">Class</span>
                <select
                  value={form.class_code}
                  onChange={(e) =>
                    setForm({ ...form, class_code: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="">— All / General —</option>
                  {classTypes.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-zinc-300">Description</span>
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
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
        warningText="If this item is still assigned to a personnel loadout, Postgres FK constraints will block deletion."
      />
    </div>
  );
}
