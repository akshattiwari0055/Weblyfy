import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";
import { AuthShell } from "@/components/layouts/auth-shell";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your Weblyfy account password.",
};

export default function ForgotPasswordPage() {
  const { isConfigured } = getSupabaseEnv();

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your business email and we'll send a recovery link."
    >
      <ForgotPasswordForm supabaseConfigured={isConfigured} />
    </AuthShell>
  );
}
