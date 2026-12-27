"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { GoogleAuthButton } from "@/components/forms/google-auth-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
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
    const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//")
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
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
        >
          {authError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Business email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="aarav@malabarhospitality.in"
            hasError={Boolean(errors.email)}
            disabled={!supabaseConfigured || isSubmitting}
            {...register("email")}
          />
          <FormError message={errors.email?.message} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-accent hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="••••••••••••"
            hasError={Boolean(errors.password)}
            disabled={!supabaseConfigured || isSubmitting}
            {...register("password")}
          />
          <FormError message={errors.password?.message} />
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <Checkbox
                id="rememberMe"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                disabled={!supabaseConfigured || isSubmitting}
              />
            )}
          />
          <Label
            htmlFor="rememberMe"
            className="text-xs font-normal text-muted-foreground cursor-pointer"
          >
            Keep me signed in on this device
          </Label>
        </div>

        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingText="Signing in..."
          disabled={!supabaseConfigured}
        >
          Sign in to Weblyfy
        </Button>
      </form>

      {googleAuthEnabled && supabaseConfigured && (
        <GoogleAuthButton nextPath={nextPath} />
      )}

      <p className="text-center text-xs text-muted-foreground">
        New to Weblyfy?{" "}
        <Link
          href="/register"
          className="font-medium text-accent hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
