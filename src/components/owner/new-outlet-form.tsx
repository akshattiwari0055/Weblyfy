"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { BrandImageUploader } from "@/components/owner/brand-image-uploader";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createOutletSchema,
  OWNER_OUTLET_TYPES,
  type CreateOutletInput,
} from "@/lib/validations/owner";
import { createOutletAction } from "@/services/owner-actions";

interface NewOutletFormProps {
  organisationId: string;
}

export function NewOutletForm({ organisationId }: NewOutletFormProps) {
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createOutletSchema),
    defaultValues: {
      name: "",
      outlet_type: "Fine Dining" as const,
      description: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "",
      postal_code: "",
      opening_hours_summary: "09:00 AM - 11:00 PM",
      table_count: 12,
      cover_image_url: null as string | null,
    },
  });

  async function onSubmit(values: CreateOutletInput) {
    const res = await createOutletAction(values);
    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Outlet created successfully.");
    router.push(`/dashboard/outlets/${res.outletId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Outlet name *</Label>
            <Input
              id="name"
              placeholder="The Grand Rooftop"
              hasError={Boolean(errors.name)}
              {...register("name")}
            />
            <FormError message={errors.name?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="outlet_type">Outlet type *</Label>
            <select
              id="outlet_type"
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              {...register("outlet_type")}
            >
              {OWNER_OUTLET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            rows={2}
            placeholder="Cuisine style, ambiance, or floor location..."
            className="w-full rounded-lg border border-input bg-surface p-3 text-sm"
            {...register("description")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone *</Label>
            <Input
              id="phone"
              placeholder="+91 98765 43210"
              hasError={Boolean(errors.phone)}
              {...register("phone")}
            />
            <FormError message={errors.phone?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Outlet email</Label>
            <Input
              id="email"
              type="email"
              placeholder="rooftop@grandhotel.in"
              hasError={Boolean(errors.email)}
              {...register("email")}
            />
            <FormError message={errors.email?.message} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="address">Full address *</Label>
          <Input
            id="address"
            placeholder="Floor 18, MG Road"
            hasError={Boolean(errors.address)}
            {...register("address")}
          />
          <FormError message={errors.address?.message} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              hasError={Boolean(errors.city)}
              {...register("city")}
            />
            <FormError message={errors.city?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">State *</Label>
            <Input
              id="state"
              hasError={Boolean(errors.state)}
              {...register("state")}
            />
            <FormError message={errors.state?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postal_code">Postal code *</Label>
            <Input
              id="postal_code"
              hasError={Boolean(errors.postal_code)}
              {...register("postal_code")}
            />
            <FormError message={errors.postal_code?.message} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="opening_hours_summary">Opening hours</Label>
            <Input
              id="opening_hours_summary"
              {...register("opening_hours_summary")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="table_count">Number of tables</Label>
            <Input
              id="table_count"
              type="number"
              min={0}
              {...register("table_count", { valueAsNumber: true })}
            />
          </div>
        </div>

        <Controller
          control={control}
          name="cover_image_url"
          render={({ field }) => (
            <BrandImageUploader
              organisationId={organisationId}
              folder="outlets"
              label="Outlet Cover Image"
              value={field.value}
              onChange={field.onChange}
              aspect="wide"
            />
          )}
        />
      </div>

      <div className="flex items-center justify-between">
        <Button asChild variant="outline">
          <Link href="/dashboard/outlets">
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </Link>
        </Button>

        <Button
          type="submit"
          loading={isSubmitting}
          loadingText="Creating outlet..."
          className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Create Outlet
        </Button>
      </div>
    </form>
  );
}
