"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  platformSettingsSchema,
  type PlatformSettingsInput,
} from "@/lib/validations/admin";
import { updatePlatformSettingsAction } from "@/services/admin-actions";
import type { PlatformSettings } from "@/types/database";

interface SettingsFormProps {
  initialSettings: PlatformSettings | null;
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlatformSettingsInput>({
    resolver: zodResolver(platformSettingsSchema),
    defaultValues: {
      platform_name: initialSettings?.platform_name ?? "WEBLYFY",
      tagline:
        initialSettings?.tagline ?? "One platform. Every table. Every order.",
      support_email: initialSettings?.support_email ?? "support@weblyfy.in",
      default_currency:
        (initialSettings?.default_currency as PlatformSettingsInput["default_currency"]) ??
        "INR",
      default_timezone: initialSettings?.default_timezone ?? "Asia/Kolkata",
      allow_public_registration:
        initialSettings?.allow_public_registration ?? true,
      require_application_approval:
        initialSettings?.require_application_approval ?? true,
      maintenance_mode: initialSettings?.maintenance_mode ?? false,
    },
  });

  async function onSubmit(values: PlatformSettingsInput) {
    const res = await updatePlatformSettingsAction(values);
    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Platform settings saved.");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {!initialSettings && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              Platform Settings Table Not Seeded Yet
            </p>
            <p className="mt-0.5 opacity-90">
              Run migration{" "}
              <code className="font-mono">
                20261227000003_admin_foundation.sql
              </code>{" "}
              in Supabase SQL Editor to persist changes.
            </p>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Platform Information &amp; Branding
          </h2>
          <p className="text-xs text-muted-foreground">
            Core identity and support metadata displayed across Weblyfy.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="platform_name">Platform name</Label>
            <Input
              id="platform_name"
              hasError={Boolean(errors.platform_name)}
              {...register("platform_name")}
            />
            <FormError message={errors.platform_name?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="support_email">Support email</Label>
            <Input
              id="support_email"
              type="email"
              hasError={Boolean(errors.support_email)}
              {...register("support_email")}
            />
            <FormError message={errors.support_email?.message} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tagline">Platform tagline</Label>
          <Input
            id="tagline"
            hasError={Boolean(errors.tagline)}
            {...register("tagline")}
          />
          <FormError message={errors.tagline?.message} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Regional Defaults
          </h2>
          <p className="text-xs text-muted-foreground">
            Default currency and timezone applied to newly provisioned outlets.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="default_currency">Default currency</Label>
            <select
              id="default_currency"
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              {...register("default_currency")}
            >
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
              <option value="AED">AED — UAE Dirham</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="default_timezone">Default timezone</Label>
            <Input
              id="default_timezone"
              hasError={Boolean(errors.default_timezone)}
              {...register("default_timezone")}
            />
            <FormError message={errors.default_timezone?.message} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Onboarding &amp; Maintenance Controls
          </h2>
          <p className="text-xs text-muted-foreground">
            Control public signups, approval requirements, and maintenance mode.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
            <Controller
              control={control}
              name="allow_public_registration"
              render={({ field }) => (
                <Checkbox
                  id="allow_public_registration"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                  className="mt-0.5"
                />
              )}
            />
            <div>
              <Label
                htmlFor="allow_public_registration"
                className="text-sm font-medium text-foreground cursor-pointer"
              >
                Allow public restaurant registrations
              </Label>
              <p className="text-xs text-muted-foreground">
                Enable hospitality owners to register new organisations from
                /register.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
            <Controller
              control={control}
              name="require_application_approval"
              render={({ field }) => (
                <Checkbox
                  id="require_application_approval"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                  className="mt-0.5"
                />
              )}
            />
            <div>
              <Label
                htmlFor="require_application_approval"
                className="text-sm font-medium text-foreground cursor-pointer"
              >
                Require Super Admin approval before onboarding
              </Label>
              <p className="text-xs text-muted-foreground">
                New organisations start in pending state until approved in
                /admin/applications.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5">
            <Controller
              control={control}
              name="maintenance_mode"
              render={({ field }) => (
                <Checkbox
                  id="maintenance_mode"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                  className="mt-0.5"
                />
              )}
            />
            <div>
              <Label
                htmlFor="maintenance_mode"
                className="text-sm font-medium text-destructive cursor-pointer"
              >
                Enable platform maintenance mode
              </Label>
              <p className="text-xs text-muted-foreground">
                Flags maintenance mode across platform configuration for planned
                upgrades.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={isSubmitting}
          loadingText="Saving settings..."
        >
          <Save className="h-4 w-4" />
          Save Platform Settings
        </Button>
      </div>
    </form>
  );
}
