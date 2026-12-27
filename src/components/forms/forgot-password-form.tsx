"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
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
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-foreground">
            Recovery email sent
          </h3>
          <p className="text-sm text-muted-foreground">
            If an account exists for{" "}
            <span className="font-medium text-foreground">{sentTo}</span>, you
            will receive a password reset link shortly.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Return to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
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

        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingText="Sending recovery link..."
          disabled={!supabaseConfigured}
        >
          Send recovery email
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground">
        Remembered your password?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
