import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/forms/login-form";
import { AuthShell } from "@/components/layouts/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Weblyfy Restaurant OS workspace.",
};

export default function LoginPage() {
  const { isConfigured, googleAuthEnabled } = getSupabaseEnv();

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to access your restaurant and hotel operations."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-11 w-full bg-white/[0.06]" />
            <Skeleton className="h-11 w-full bg-white/[0.06]" />
            <Skeleton className="h-11 w-full bg-white/[0.06]" />
          </div>
        }
      >
        <LoginForm
          supabaseConfigured={isConfigured}
          googleAuthEnabled={googleAuthEnabled}
        />
      </Suspense>
    </AuthShell>
  );
}
