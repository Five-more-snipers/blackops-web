import { Suspense } from "react";
import { LoginClient } from "@/components/auth/LoginClient";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-xs text-zinc-500">
          Loading authentication gateway...
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
