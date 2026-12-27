"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { BrandImageUploader } from "@/components/owner/brand-image-uploader";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  businessProfileSchema,
  type BusinessProfileInput,
} from "@/lib/validations/owner";
import { updateBusinessProfileAction } from "@/services/owner-actions";
import type { Organisation, OrganisationBranding } from "@/types/database";

interface BusinessProfileFormProps {
  organisation: Organisation;
  branding: OrganisationBranding | null;
}

export function BusinessProfileForm({
  organisation,
  branding,
}: BusinessProfileFormProps) {
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BusinessProfileInput>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: {
      legal_name: organisation.legal_name ?? "",
      name: organisation.name,
      description: organisation.description ?? "",
      category: organisation.category ?? "",
      email: organisation.email ?? "",
      phone: organisation.phone ?? "",
      website: organisation.website ?? "",
      year_established: organisation.year_established ?? null,
      country: organisation.country ?? "India",
      state: organisation.state ?? "",
      city: organisation.city ?? "",
      full_address: organisation.full_address ?? "",
      postal_code: organisation.postal_code ?? "",
      gst_number: organisation.gst_number ?? "",
      fssai_number: organisation.fssai_number ?? "",
      registration_number: organisation.registration_number ?? "",
      logo_url: branding?.logo_url ?? organisation.logo_url ?? null,
      cover_image_url: branding?.cover_image_url ?? null,
      primary_color: branding?.primary_color ?? "#E62E4D",
      secondary_color: branding?.secondary_color ?? "#111827",
      instagram_url: branding?.instagram_url ?? "",
      facebook_url: branding?.facebook_url ?? "",
      twitter_url: branding?.twitter_url ?? "",
    },
  });

  async function onSubmit(values: BusinessProfileInput) {
    const res = await updateBusinessProfileAction(values);
    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Business profile saved.");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {/* Basic Information */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold">Basic Information</h2>
          <p className="text-xs text-muted-foreground">
            Core identity and contact information for your organisation.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="legal_name">Legal business name</Label>
            <Input
              id="legal_name"
              placeholder="Malabar Hospitality Pvt. Ltd."
              {...register("legal_name")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Display name *</Label>
            <Input
              id="name"
              hasError={Boolean(errors.name)}
              {...register("name")}
            />
            <FormError message={errors.name?.message} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="category">Business category</Label>
            <Input
              id="category"
              placeholder="Luxury Hotel / Fine Dining"
              {...register("category")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Business email</Label>
            <Input
              id="email"
              type="email"
              hasError={Boolean(errors.email)}
              {...register("email")}
            />
            <FormError message={errors.email?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Business phone</Label>
            <Input id="phone" placeholder="+91 98765 43210" {...register("phone")} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              hasError={Boolean(errors.website)}
              placeholder="https://example.in"
              {...register("website")}
            />
            <FormError message={errors.website?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="year_established">Year established</Label>
            <Input
              id="year_established"
              type="number"
              {...register("year_established", {
                setValueAs: (v) => (v === "" ? null : Number(v)),
              })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Business description</Label>
          <textarea
            id="description"
            rows={3}
            className="w-full rounded-lg border border-input bg-surface p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register("description")}
          />
        </div>
      </section>

      {/* Address */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-semibold">Registered Address</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="country">Country</Label>
            <Input id="country" {...register("country")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">State</Label>
            <Input id="state" {...register("state")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <Input id="city" {...register("city")} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="full_address">Full address</Label>
            <Input id="full_address" {...register("full_address")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postal_code">Postal code</Label>
            <Input id="postal_code" {...register("postal_code")} />
          </div>
        </div>
      </section>

      {/* Business Identity & Branding */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5">
        <div>
          <h2 className="text-base font-semibold">Business Identity</h2>
          <p className="text-xs text-muted-foreground">
            Upload your logo, cover image, brand colours, and social profiles.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <Controller
              control={control}
              name="logo_url"
              render={({ field }) => (
                <BrandImageUploader
                  organisationId={organisation.id}
                  folder="logo"
                  label="Business Logo"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <div className="md:col-span-8">
            <Controller
              control={control}
              name="cover_image_url"
              render={({ field }) => (
                <BrandImageUploader
                  organisationId={organisation.id}
                  folder="cover"
                  label="Cover Image"
                  value={field.value}
                  onChange={field.onChange}
                  aspect="wide"
                />
              )}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="primary_color">Primary brand colour</Label>
            <div className="flex items-center gap-2">
              <Input id="primary_color" {...register("primary_color")} />
            </div>
            <FormError message={errors.primary_color?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="secondary_color">Secondary brand colour</Label>
            <Input id="secondary_color" {...register("secondary_color")} />
            <FormError message={errors.secondary_color?.message} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="instagram_url">Instagram URL</Label>
            <Input
              id="instagram_url"
              placeholder="https://instagram.com/..."
              {...register("instagram_url")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="facebook_url">Facebook URL</Label>
            <Input
              id="facebook_url"
              placeholder="https://facebook.com/..."
              {...register("facebook_url")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="twitter_url">X / Twitter URL</Label>
            <Input
              id="twitter_url"
              placeholder="https://x.com/..."
              {...register("twitter_url")}
            />
          </div>
        </div>
      </section>

      {/* Compliance & Registration Details */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Compliance &amp; Registration Details
          </h2>
          <p className="text-xs text-muted-foreground">
            Optional / configurable tax and food safety identifiers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="gst_number">GST number</Label>
            <Input
              id="gst_number"
              placeholder="29ABCDE1234F1Z5"
              {...register("gst_number")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fssai_number">FSSAI licence number</Label>
            <Input
              id="fssai_number"
              placeholder="11223344556677"
              {...register("fssai_number")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="registration_number">
              Business registration number
            </Label>
            <Input
              id="registration_number"
              placeholder="CIN / Udyam / LLPIN"
              {...register("registration_number")}
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={isSubmitting}
          loadingText="Saving profile..."
          className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          <Save className="h-4 w-4" />
          Save Business Profile
        </Button>
      </div>
    </form>
  );
}
