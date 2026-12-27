"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MailCheck } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { GoogleAuthButton } from "@/components/forms/google-auth-button";
import { Input } from "@/components/ui/input";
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
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-foreground">
            Check your inbox
          </h3>
          <p className="text-sm text-muted-foreground">
            We sent a verification link to{" "}
            <span className="font-medium text-foreground">
              {registeredEmail}
            </span>
            . Confirm your email to continue setting up your organisation.
          </p>
        </div>
        <div className="pt-2">
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Aarav Sharma"
            hasError={Boolean(errors.fullName)}
            disabled={!supabaseConfigured || isSubmitting}
            {...register("fullName")}
          />
          <FormError message={errors.fullName?.message} />
        </div>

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
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            hasError={Boolean(errors.password)}
            disabled={!supabaseConfigured || isSubmitting}
            {...register("password")}
          />
          {passwordValue.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Password strength</span>
                <span
                  className={cn(
                    "font-medium",
                    strength.score <= 1 && "text-destructive",
                    strength.score === 2 && "text-amber-600 dark:text-amber-400",
                    strength.score >= 3 && "text-emerald-600 dark:text-emerald-400"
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
                          ? "bg-destructive"
                          : strength.score === 2
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                        : "bg-muted"
                    )}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.length
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                    )}
                  />
                  8+ characters
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.uppercase
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                    )}
                  />
                  Uppercase letter
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.lowercase
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                    )}
                  />
                  Lowercase letter
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.number
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                    )}
                  />
                  Number
                </span>
                <span className="col-span-2 flex items-center gap-1">
                  <CheckCircle2
                    className={cn(
                      "h-3 w-3",
                      strength.checks.special
                        ? "text-emerald-500"
                        : "text-muted-foreground/40"
                    )}
                  />
                  Special character (recommended)
                </span>
              </div>
            </div>
          )}
          <FormError message={errors.password?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            hasError={Boolean(errors.confirmPassword)}
            disabled={!supabaseConfigured || isSubmitting}
            {...register("confirmPassword")}
          />
          <FormError message={errors.confirmPassword?.message} />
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
                  className="mt-0.5"
                />
              )}
            />
            <Label
              htmlFor="acceptTerms"
              className="text-xs font-normal leading-relaxed text-muted-foreground cursor-pointer"
            >
              I agree to the Weblyfy Terms of Service and Privacy Policy for
              commercial hospitality operations.
            </Label>
          </div>
          <FormError message={errors.acceptTerms?.message} />
        </div>

        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingText="Creating account..."
          disabled={!supabaseConfigured}
        >
          Create Weblyfy account
        </Button>
      </form>

      {googleAuthEnabled && supabaseConfigured && (
        <GoogleAuthButton nextPath="/onboarding" />
      )}

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
