"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { GoogleAuthButton } from "@/components/forms/google-auth-button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

interface LoginFormProps {
  supabaseConfigured: boolean;
  googleAuthEnabled: boolean;
}

export function LoginForm({
  supabaseConfigured,
  googleAuthEnabled,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = React.useState(false);

  const authError = searchParams.get("error");
  const nextPath = searchParams.get("next") || "/overview";

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  async function onSubmit(values: LoginInput) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured. Check your .env.local file.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Signed in successfully");
    const safeNext =
      nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : "/overview";
    router.push(safeNext);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {authError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
        >
          {authError}
        </div>
      )}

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
              placeholder="Enter your business email"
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="password"
              className="text-[13px] font-medium text-zinc-200 whitespace-nowrap"
            >
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#E92750] whitespace-nowrap transition-colors hover:text-[#fb7185] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password) || undefined}
              disabled={!supabaseConfigured || isSubmitting}
              className={cn(
                "flex h-11 w-full rounded-lg border bg-[#191922] pl-10 pr-11 text-sm text-[#F4F4F6] placeholder:text-zinc-500 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
                errors.password
                  ? "border-red-500/60 focus-visible:ring-red-500/40"
                  : "border-white/[0.1] hover:border-white/[0.2] focus-visible:border-[#E92750]/70 focus-visible:ring-[#E92750]/30"
              )}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-2 right-0 flex items-center justify-center border-l border-white/[0.1] px-3.5 text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:text-white cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FormError message={errors.password?.message} className="text-red-400" />
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <Checkbox
                id="rememberMe"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                disabled={!supabaseConfigured || isSubmitting}
                className="border-white/25 bg-[#191922] data-[state=checked]:border-[#E92750] data-[state=checked]:bg-[#E92750] data-[state=checked]:text-white"
              />
            )}
          />
          <Label
            htmlFor="rememberMe"
            className="text-xs font-normal text-zinc-300 cursor-pointer"
          >
            Keep me signed in on this device
          </Label>
        </div>

        <button
          type="submit"
          disabled={!supabaseConfigured || isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="group mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E92750] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#d61f47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121219] disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in to Weblyfy</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </form>

      {googleAuthEnabled && supabaseConfigured && (
        <GoogleAuthButton nextPath={nextPath} />
      )}

      <p className="pt-1 text-center text-xs text-zinc-400">
        New to Weblyfy?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#E92750] transition-colors hover:text-[#fb7185] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
