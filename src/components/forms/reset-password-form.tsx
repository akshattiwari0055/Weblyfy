"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-[#F4F4F6]">
            Password updated
          </h3>
          <p className="text-sm text-zinc-400">
            Your password has been reset. You can now continue to your Weblyfy
            workspace.
          </p>
        </div>
        <Link
          href="/overview"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#E92750] text-sm font-semibold text-white transition-colors hover:bg-[#d61f47]"
        >
          Continue to dashboard
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-[13px] font-medium text-zinc-200">
          New password
        </Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          hasError={Boolean(errors.password)}
          disabled={!supabaseConfigured || isSubmitting}
          className="border-white/[0.1] bg-[#191922] text-[#F4F4F6] placeholder:text-zinc-500 hover:border-white/[0.2] focus-visible:border-[#E92750]/70 focus-visible:ring-[#E92750]/30"
          {...register("password")}
        />
        <FormError message={errors.password?.message} className="text-red-400" />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="confirmPassword"
          className="text-[13px] font-medium text-zinc-200"
        >
          Confirm new password
        </Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          hasError={Boolean(errors.confirmPassword)}
          disabled={!supabaseConfigured || isSubmitting}
          className="border-white/[0.1] bg-[#191922] text-[#F4F4F6] placeholder:text-zinc-500 hover:border-white/[0.2] focus-visible:border-[#E92750]/70 focus-visible:ring-[#E92750]/30"
          {...register("confirmPassword")}
        />
        <FormError
          message={errors.confirmPassword?.message}
          className="text-red-400"
        />
      </div>

      <button
        type="submit"
        disabled={!supabaseConfigured || isSubmitting}
        aria-busy={isSubmitting || undefined}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E92750] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#d61f47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/70 disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Updating password...</span>
          </>
        ) : (
          "Update password"
        )}
      </button>
    </form>
  );
}
