"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseClient } from "@/lib/supabase";
import {
  classTypeSchema,
  countrySchema,
  factionGroupSchema,
  factionSchema,
  gadgetSchema,
  manufacturerSchema,
  personnelSchema,
  rankLevelSchema,
  subGroupSchema,
  weaponSchema,
} from "@/lib/schemas";
import type { ReferenceTableName } from "@/types/database";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const REFERENCE_TABLES = new Set<ReferenceTableName>([
  "country",
  "class_type",
  "manufacturer",
  "faction",
  "faction_group",
  "sub_group",
  "rank_level",
]);

function mapDbError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "23505":
      return "Kode sudah digunakan oleh data lain.";
    case "23503":
      return "Data masih dipakai oleh relasi lain atau kode referensi tidak valid.";
    case "23502":
      return "Ada kolom wajib yang belum terisi.";
    case "42501":
      return "Akses ditolak oleh kebijakan RLS Supabase.";
    default:
      return error.message || "Terjadi kesalahan pada database.";
  }
}

export async function savePersonnelAction(
  mode: "create" | "edit",
  payload: unknown
): Promise<ActionResult> {
  const parsed = personnelSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data personel tidak valid.",
    };
  }

  const supabase = getSupabaseClient();
  const data = parsed.data;

  if (mode === "create") {
    const { error } = await supabase.from("personnel").insert(data);
    if (error) return { ok: false, error: mapDbError(error) };
  } else {
    const { code, ...rest } = data;
    const { error } = await supabase
      .from("personnel")
      .update(rest)
      .eq("code", code);
    if (error) return { ok: false, error: mapDbError(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePersonnelAction(
  code: string
): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Kode personel tidak valid." };

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("personnel")
    .delete()
    .eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveWeaponAction(
  mode: "create" | "edit",
  payload: unknown
): Promise<ActionResult> {
  const parsed = weaponSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data senjata tidak valid.",
    };
  }

  const supabase = getSupabaseClient();
  const data = parsed.data;

  if (mode === "create") {
    const { error } = await supabase.from("weapon").insert(data);
    if (error) return { ok: false, error: mapDbError(error) };
  } else {
    const { code, ...rest } = data;
    const { error } = await supabase
      .from("weapon")
      .update(rest)
      .eq("code", code);
    if (error) return { ok: false, error: mapDbError(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteWeaponAction(code: string): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Kode senjata tidak valid." };

  const supabase = getSupabaseClient();
  const { error } = await supabase.from("weapon").delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveGadgetAction(
  mode: "create" | "edit",
  payload: unknown
): Promise<ActionResult> {
  const parsed = gadgetSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data gadget tidak valid.",
    };
  }

  const supabase = getSupabaseClient();
  const data = parsed.data;

  if (mode === "create") {
    const { error } = await supabase.from("gadget").insert(data);
    if (error) return { ok: false, error: mapDbError(error) };
  } else {
    const { code, ...rest } = data;
    const { error } = await supabase
      .from("gadget")
      .update(rest)
      .eq("code", code);
    if (error) return { ok: false, error: mapDbError(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteGadgetAction(code: string): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Kode gadget tidak valid." };

  const supabase = getSupabaseClient();
  const { error } = await supabase.from("gadget").delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveReferenceAction(
  table: ReferenceTableName,
  mode: "create" | "edit",
  payload: unknown
): Promise<ActionResult> {
  if (!REFERENCE_TABLES.has(table)) {
    return { ok: false, error: "Tabel referensi tidak dikenal." };
  }

  const supabase = getSupabaseClient();

  switch (table) {
    case "country": {
      const parsed = countrySchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data negara tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("country").insert(parsed.data)
          : await supabase.from("country").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "class_type": {
      const parsed = classTypeSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data class tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("class_type").insert(parsed.data)
          : await supabase.from("class_type").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "faction": {
      const parsed = factionSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data fraksi tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("faction").insert(parsed.data)
          : await supabase.from("faction").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "faction_group": {
      const parsed = factionGroupSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data group tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("faction_group").insert(parsed.data)
          : await supabase
              .from("faction_group")
              .update(rest)
              .eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "sub_group": {
      const parsed = subGroupSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Data sub-group tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("sub_group").insert(parsed.data)
          : await supabase.from("sub_group").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "rank_level": {
      const parsed = rankLevelSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data rank tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("rank_level").insert(parsed.data)
          : await supabase.from("rank_level").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
    case "manufacturer": {
      const parsed = manufacturerSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Data manufaktur tidak valid.",
        };
      }
      const { code, ...rest } = parsed.data;
      const { error } =
        mode === "create"
          ? await supabase.from("manufacturer").insert(parsed.data)
          : await supabase.from("manufacturer").update(rest).eq("code", code);
      if (error) return { ok: false, error: mapDbError(error) };
      break;
    }
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteReferenceAction(
  table: ReferenceTableName,
  code: string
): Promise<ActionResult> {
  if (!REFERENCE_TABLES.has(table)) {
    return { ok: false, error: "Tabel referensi tidak dikenal." };
  }

  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Kode data tidak valid." };

  const supabase = getSupabaseClient();
  const { error } = await supabase.from(table).delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidatePath("/", "layout");
  return { ok: true };
}
