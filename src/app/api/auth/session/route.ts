import { NextResponse } from "next/server";
import { getCurrentAdminUser } from "@/lib/supabase-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentAdminUser();
  return NextResponse.json(
    {
      authenticated: Boolean(user?.isAdmin),
      user,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
