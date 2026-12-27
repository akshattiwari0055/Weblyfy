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
import type { PlatformSettings } from "@/types/database";
import { updatePlatformSettingsAction } from "@/services/admin-actions";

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
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">
              Platform Settings Table Not Seeded Yet
            </p>
            <p className="mt-0.5 text-amber-200/80">
              Run migration{" "}
              <code className="font-mono">
                20261227000003_admin_foundation.sql
              </code>{" "}
              in Supabase SQL Editor to persist changes.
            </p>
          </div>
        </div>
      )}

      {/* Platform Information & Branding */}
      <section className="rounded-xl border border-[#263244] bg-[#111827] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Platform Information &amp; Branding
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Core identity and support metadata displayed across Weblyfy.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="platform_name" className="text-[#F8FAFC]">
              Platform name
            </Label>
            <Input
              id="platform_name"
              hasError={Boolean(errors.platform_name)}
              className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
              {...register("platform_name")}
            />
            <FormError message={errors.platform_name?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="support_email" className="text-[#F8FAFC]">
              Support email
            </Label>
            <Input
              id="support_email"
              type="email"
              hasError={Boolean(errors.support_email)}
              className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
              {...register("support_email")}
            />
            <FormError message={errors.support_email?.message} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tagline" className="text-[#F8FAFC]">
            Platform tagline
          </Label>
          <Input
            id="tagline"
            hasError={Boolean(errors.tagline)}
            className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
            {...register("tagline")}
          />
          <FormError message={errors.tagline?.message} />
        </div>
      </section>

      {/* Regional Defaults */}
      <section className="rounded-xl border border-[#263244] bg-[#111827] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Regional Defaults
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Default currency and timezone applied to newly provisioned outlets.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="default_currency" className="text-[#F8FAFC]">
              Default currency
            </Label>
            <select
              id="default_currency"
              className="flex h-10 w-full rounded-lg border border-[#263244] bg-[#0B0F19] px-3 text-sm text-[#F8FAFC] focus:border-[#60A5FA] focus:outline-none"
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
            <Label htmlFor="default_timezone" className="text-[#F8FAFC]">
              Default timezone
            </Label>
            <Input
              id="default_timezone"
              hasError={Boolean(errors.default_timezone)}
              className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
              {...register("default_timezone")}
            />
            <FormError message={errors.default_timezone?.message} />
          </div>
        </div>
      </section>

      {/* Registration & Maintenance Controls */}
      <section className="rounded-xl border border-[#263244] bg-[#111827] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Onboarding &amp; Maintenance Controls
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Control public signups, approval requirements, and maintenance mode.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-lg border border-[#263244] bg-[#0B0F19] p-3.5">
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
                className="text-sm font-medium text-[#F8FAFC] cursor-pointer"
              >
                Allow public restaurant registrations
              </Label>
              <p className="text-xs text-[#94A3B8]">
                Enable hospitality owners to register new organisations from
                /register.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-[#263244] bg-[#0B0F19] p-3.5">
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
                className="text-sm font-medium text-[#F8FAFC] cursor-pointer"
              >
                Require Super Admin approval before onboarding
              </Label>
              <p className="text-xs text-[#94A3B8]">
                New organisations start in pending state until approved in
                /admin/applications.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/5 p-3.5">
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
                className="text-sm font-medium text-red-300 cursor-pointer"
              >
                Enable platform maintenance mode
              </Label>
              <p className="text-xs text-[#94A3B8]">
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
          className="bg-[#60A5FA] text-[#0B0F19] hover:bg-[#60A5FA]/90"
        >
          <Save className="h-4 w-4" />
          Save Platform Settings
        </Button>
      </div>
    </form>
  );
}
