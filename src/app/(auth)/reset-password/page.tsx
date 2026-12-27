import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import { AuthShell } from "@/components/layouts/auth-shell";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Set new password",
  description: "Choose a new password for your Weblyfy account.",
};

export default function ResetPasswordPage() {
  const { isConfigured } = getSupabaseEnv();

  return (
    <AuthShell
      title="Set a new password"
      description="Choose a strong password for your Weblyfy account."
    >
      <ResetPasswordForm supabaseConfigured={isConfigured} />
    </AuthShell>
  );
}
