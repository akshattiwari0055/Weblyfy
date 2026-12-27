"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/validations/auth";

interface ResetPasswordFormProps {
  supabaseConfigured: boolean;
}

export function ResetPasswordForm({
  supabaseConfigured,
}: ResetPasswordFormProps) {
  const [completed, setCompleted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ResetPasswordInput) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    setCompleted(true);
    toast.success("Password updated successfully.");
  }

  if (completed) {
    return (
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-foreground">
            Password updated
          </h3>
          <p className="text-sm text-muted-foreground">
            Your password has been reset. You can now continue to your Weblyfy
            workspace.
          </p>
        </div>
        <Button asChild className="w-full">
          <Link href="/overview">Continue to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          hasError={Boolean(errors.password)}
          disabled={!supabaseConfigured || isSubmitting}
          {...register("password")}
        />
        <FormError message={errors.password?.message} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          hasError={Boolean(errors.confirmPassword)}
          disabled={!supabaseConfigured || isSubmitting}
          {...register("confirmPassword")}
        />
        <FormError message={errors.confirmPassword?.message} />
      </div>

      <Button
        type="submit"
        className="w-full"
        loading={isSubmitting}
        loadingText="Updating password..."
        disabled={!supabaseConfigured}
      >
        Update password
      </Button>
    </form>
  );
}
