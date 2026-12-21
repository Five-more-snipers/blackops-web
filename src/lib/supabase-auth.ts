import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { decryptCookieValue, encryptCookieValue } from "@/lib/crypto-cookie";
import type { Database } from "@/types/database";

export interface AuthUserSummary {
  id: string;
  email: string;
  codename: string;
  isAdmin: boolean;
}

function getPublicSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return { url, anonKey };
}

export async function hasAuthCookies(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.getAll().some((c) => c.name.startsWith("sb-"));
}

export async function createSupabaseAuthServerClient() {
  const { url, anonKey } = getPublicSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        const decrypted: Array<{ name: string; value: string }> = [];
        for (const cookie of cookieStore.getAll()) {
          if (cookie.name.startsWith("sb-")) {
            const plain = decryptCookieValue(cookie.value);
            if (plain !== null) {
              decrypted.push({ name: cookie.name, value: plain });
            }
          } else {
            decrypted.push({ name: cookie.name, value: cookie.value });
          }
        }
        return decrypted;
      },
      setAll(cookiesToSet) {
        const prepared = cookiesToSet.map(({ name, value, options }) => {
          const isClearing = !value || options?.maxAge === 0;
          const storedValue =
            !isClearing && name.startsWith("sb-")
              ? encryptCookieValue(value)
              : value;
          return { name, storedValue, options };
        });

        try {
          for (const { name, storedValue, options } of prepared) {
            cookieStore.set(name, storedValue, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              path: "/",
            });
          }
        } catch {
          // Called from a Server Component where cookie mutation is disallowed.
        }
      },
    },
  });
}

export async function getCurrentAdminUser(): Promise<AuthUserSummary | null> {
  if (!(await hasAuthCookies())) {
    return null;
  }

  try {
    const supabase = await createSupabaseAuthServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const codename = String(
      user.app_metadata?.codename ??
        user.user_metadata?.codename ??
        user.email ??
        "COMMAND"
    );

    return {
      id: user.id,
      email: user.email ?? "",
      codename,
      isAdmin: user.app_metadata?.role === "blackops_admin",
    };
  } catch {
    return null;
  }
}

export async function requireAdminSupabaseClient(): Promise<{
  supabase: Awaited<ReturnType<typeof createSupabaseAuthServerClient>> | null;
  error: string | null;
}> {
  if (!(await hasAuthCookies())) {
    return {
      supabase: null,
      error: "Unauthorized: Full-access login is required to modify data.",
    };
  }

  const supabase = await createSupabaseAuthServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || user.app_metadata?.role !== "blackops_admin") {
    return {
      supabase: null,
      error: "Unauthorized: Full-access login is required to modify data.",
    };
  }

  return { supabase, error: null };
}
