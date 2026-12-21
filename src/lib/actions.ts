"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSupabaseClient } from "@/lib/supabase-auth";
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

function revalidateAllRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/personnel");
  revalidatePath("/arsenal");
  revalidatePath("/factions");
  revalidatePath("/reference");
  revalidatePath("/audit");
}

function mapDbError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "23505":
      return "Code is already in use by another record.";
    case "23503":
      return "Record is still referenced by other data or the reference code is invalid.";
    case "23502":
      return "A required column is missing.";
    case "42501":
      return "Access denied by Supabase RLS policy.";
    default:
      return error.message || "A database error occurred.";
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
      error: parsed.error.issues[0]?.message ?? "Invalid personnel data.",
    };
  }

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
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

  revalidateAllRoutes();
  return { ok: true };
}

export async function deletePersonnelAction(
  code: string
): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Invalid personnel code." };

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
  const { error } = await supabase
    .from("personnel")
    .delete()
    .eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidateAllRoutes();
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
      error: parsed.error.issues[0]?.message ?? "Invalid weapon data.",
    };
  }

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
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

  revalidateAllRoutes();
  return { ok: true };
}

export async function deleteWeaponAction(code: string): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Invalid weapon code." };

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
  const { error } = await supabase.from("weapon").delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidateAllRoutes();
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
      error: parsed.error.issues[0]?.message ?? "Invalid gadget data.",
    };
  }

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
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

  revalidateAllRoutes();
  return { ok: true };
}

export async function deleteGadgetAction(code: string): Promise<ActionResult> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Invalid gadget code." };

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
  const { error } = await supabase.from("gadget").delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidateAllRoutes();
  return { ok: true };
}

export async function saveReferenceAction(
  table: ReferenceTableName,
  mode: "create" | "edit",
  payload: unknown
): Promise<ActionResult> {
  if (!REFERENCE_TABLES.has(table)) {
    return { ok: false, error: "Unknown reference table." };
  }

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  switch (table) {
    case "country": {
      const parsed = countrySchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Invalid country data.",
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
          error: parsed.error.issues[0]?.message ?? "Invalid class data.",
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
          error: parsed.error.issues[0]?.message ?? "Invalid faction data.",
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
          error: parsed.error.issues[0]?.message ?? "Invalid group data.",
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
            parsed.error.issues[0]?.message ?? "Invalid sub-group data.",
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
          error: parsed.error.issues[0]?.message ?? "Invalid rank data.",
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
            parsed.error.issues[0]?.message ?? "Invalid manufacturer data.",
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

  revalidateAllRoutes();
  return { ok: true };
}

export async function deleteReferenceAction(
  table: ReferenceTableName,
  code: string
): Promise<ActionResult> {
  if (!REFERENCE_TABLES.has(table)) {
    return { ok: false, error: "Unknown reference table." };
  }

  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Invalid record code." };

  const { supabase, error: authError } = await requireAdminSupabaseClient();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }
  const { error } = await supabase.from(table).delete().eq("code", trimmed);
  if (error) return { ok: false, error: mapDbError(error) };

  revalidateAllRoutes();
  return { ok: true };
}
