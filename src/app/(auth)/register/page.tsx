import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/register-form";
import { AuthShell } from "@/components/layouts/auth-shell";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Weblyfy Restaurant OS account.",
};

export default function RegisterPage() {
  const { isConfigured, googleAuthEnabled } = getSupabaseEnv();

  return (
    <AuthShell
      title="Create your account"
      description="Start managing your restaurant or hotel group with Weblyfy."
    >
      <RegisterForm
        supabaseConfigured={isConfigured}
        googleAuthEnabled={googleAuthEnabled}
      />
    </AuthShell>
  );
}
