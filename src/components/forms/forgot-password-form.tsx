"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError } from "@/components/ui/form-error";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";

interface ForgotPasswordFormProps {
  supabaseConfigured: boolean;
}

export function ForgotPasswordForm({
  supabaseConfigured,
}: ForgotPasswordFormProps) {
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    const origin = window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    setSentTo(values.email);
    toast.success("Password recovery email sent.");
  }

  if (sentTo) {
    return (
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E92750]/25 bg-[#E92750]/10 text-[#E92750]">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-[#F4F4F6]">
            Recovery email sent
          </h3>
          <p className="text-sm text-zinc-400">
            If an account exists for{" "}
            <span className="font-medium text-white">{sentTo}</span>, you will
            receive a password reset link shortly.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/[0.12] bg-[#16161F] text-sm font-medium text-[#F4F4F6] transition-colors hover:bg-[#1E1E29]"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-medium text-zinc-200">
            Business email
          </Label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              aria-invalid={Boolean(errors.email) || undefined}
              disabled={!supabaseConfigured || isSubmitting}
              className={cn(
                "flex h-11 w-full rounded-lg border bg-[#191922] pl-10 pr-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-500 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
                errors.email
                  ? "border-red-500/60 focus-visible:ring-red-500/40"
                  : "border-white/[0.1] hover:border-white/[0.2] focus-visible:border-[#E92750]/70 focus-visible:ring-[#E92750]/30"
              )}
              {...register("email")}
            />
          </div>
          <FormError message={errors.email?.message} className="text-red-400" />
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
              <span>Sending recovery link...</span>
            </>
          ) : (
            "Send recovery email"
          )}
        </button>
      </form>

      <p className="text-center text-xs text-zinc-400">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#E92750] hover:text-[#fb7185] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
