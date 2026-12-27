"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { GoogleAuthButton } from "@/components/forms/google-auth-button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import {
  evaluatePasswordStrength,
  registerSchema,
  type RegisterInput,
} from "@/lib/validations/auth";

interface RegisterFormProps {
  supabaseConfigured: boolean;
  googleAuthEnabled: boolean;
}

const INPUT_CLASS =
  "flex h-10 w-full rounded-lg border border-white/[0.1] bg-[#191922] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-500 transition-colors hover:border-white/[0.2] focus-visible:border-[#E92750]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/30 disabled:cursor-not-allowed disabled:opacity-50";

export function RegisterForm({
  supabaseConfigured,
  googleAuthEnabled,
}: RegisterFormProps) {
  const router = useRouter();
  const [registeredEmail, setRegisteredEmail] = React.useState<string | null>(
    null
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const strength = evaluatePasswordStrength(passwordValue);

  async function onSubmit(values: RegisterInput) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured. Check your .env.local file.");
      return;
    }

    const origin = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        data: {
          full_name: values.fullName,
        },
      },
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data.session) {
      toast.success("Account created. Welcome to Weblyfy!");
      router.push("/onboarding");
      router.refresh();
      return;
    }

    setRegisteredEmail(values.email);
    toast.success("Verification email sent.");
  }

  if (registeredEmail) {
    return (
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-[#F4F4F6]">
            Check your inbox
          </h3>
          <p className="text-sm text-zinc-400">
            We sent a verification link to{" "}
            <span className="font-medium text-white">{registeredEmail}</span>.
            Confirm your email to continue setting up your organisation.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/[0.12] bg-[#16161F] text-sm font-medium text-[#F4F4F6] transition-colors hover:bg-[#1E1E29]"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="text-[13px] font-medium text-zinc-200">
            Full name
          </Label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Aarav Sharma"
            aria-invalid={Boolean(errors.fullName) || undefined}
            disabled={!supabaseConfigured || isSubmitting}
            className={cn(
              INPUT_CLASS,
              errors.fullName && "border-red-500/60 focus-visible:ring-red-500/40"
            )}
            {...register("fullName")}
          />
          <FormError message={errors.fullName?.message} className="text-red-400" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-medium text-zinc-200">
            Business email
          </Label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            aria-invalid={Boolean(errors.email) || undefined}
            disabled={!supabaseConfigured || isSubmitting}
            className={cn(
              INPUT_CLASS,
              errors.email && "border-red-500/60 focus-visible:ring-red-500/40"
            )}
            {...register("email")}
          />
          <FormError message={errors.email?.message} className="text-red-400" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[13px] font-medium text-zinc-200">
            Password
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
          {passwordValue.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Password strength</span>
                <span
                  className={cn(
                    "font-medium",
                    strength.score <= 1 && "text-red-400",
                    strength.score === 2 && "text-amber-400",
                    strength.score >= 3 && "text-emerald-400"
                  )}
                >
                  {strength.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((segment) => (
                  <div
                    key={segment}
                    className={cn(
                      "h-1.5 rounded-full transition-colors",
                      strength.score >= segment
                        ? strength.score <= 1
                          ? "bg-red-500"
                          : strength.score === 2
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                        : "bg-white/[0.08]"
                    )}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-zinc-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.length
                        ? "text-emerald-400"
                        : "text-zinc-600"
                    )}
                  />
                  8+ characters
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.uppercase
                        ? "text-emerald-400"
                        : "text-zinc-600"
                    )}
                  />
                  Uppercase letter
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.lowercase
                        ? "text-emerald-400"
                        : "text-zinc-600"
                    )}
                  />
                  Lowercase letter
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.number
                        ? "text-emerald-400"
                        : "text-zinc-600"
                    )}
                  />
                  Number
                </span>
                <span className="col-span-2 flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.special
                        ? "text-emerald-400"
                        : "text-zinc-600"
                    )}
                  />
                  Special character (recommended)
                </span>
              </div>
            </div>
          )}
          <FormError message={errors.password?.message} className="text-red-400" />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="confirmPassword"
            className="text-[13px] font-medium text-zinc-200"
          >
            Confirm password
          </Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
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

        <div className="space-y-1">
          <div className="flex items-start gap-2.5 pt-0.5">
            <Controller
              control={control}
              name="acceptTerms"
              render={({ field }) => (
                <Checkbox
                  id="acceptTerms"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  disabled={!supabaseConfigured || isSubmitting}
                  className="mt-0.5 border-white/25 bg-[#191922] data-[state=checked]:border-[#E92750] data-[state=checked]:bg-[#E92750] data-[state=checked]:text-white"
                />
              )}
            />
            <Label
              htmlFor="acceptTerms"
              className="text-xs font-normal leading-relaxed text-zinc-400 cursor-pointer"
            >
              I agree to the Weblyfy Terms of Service and Privacy Policy for
              commercial hospitality operations.
            </Label>
          </div>
          <FormError message={errors.acceptTerms?.message} className="text-red-400" />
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
              <span>Creating account...</span>
            </>
          ) : (
            "Create Weblyfy account"
          )}
        </button>
      </form>

      {googleAuthEnabled && supabaseConfigured && (
        <GoogleAuthButton nextPath="/onboarding" />
      )}

      <p className="text-center text-xs text-zinc-400">
        Already have an account?{" "}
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
