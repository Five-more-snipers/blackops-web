"use server";

import { cookies } from "next/headers";
import { loginSchema } from "@/lib/schemas";
import {
  createSupabaseAuthServerClient,
  type AuthUserSummary,
} from "@/lib/supabase-auth";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  user?: AuthUserSummary;
}

export async function loginAction(payload: unknown): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
    };
  }

  const supabase = await createSupabaseAuthServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: "Invalid email or password.",
    };
  }

  if (data.user.app_metadata?.role !== "blackops_admin") {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Account does not have command clearance.",
    };
  }

  const codename = String(
    data.user.app_metadata?.codename ??
      data.user.user_metadata?.codename ??
      data.user.email ??
      "COMMAND"
  );

  return {
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email ?? "",
      codename,
      isAdmin: true,
    },
  };
}

export async function logoutAction(): Promise<{ ok: boolean }> {
  try {
    const supabase = await createSupabaseAuthServerClient();
    await supabase.auth.signOut();
  } catch {
    // Proceed to clear any local encrypted cookies regardless.
  }

  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      cookieStore.delete(cookie.name);
    }
  }

  return { ok: true };
}
