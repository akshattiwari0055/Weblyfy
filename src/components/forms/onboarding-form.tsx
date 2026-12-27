"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Store } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";
import {
  createOrganisationSchema,
  type CreateOrganisationInput,
} from "@/lib/validations/auth";
import { createOrganisationAction } from "@/services/auth-actions";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function OnboardingForm() {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = React.useState(false);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrganisationInput>({
    resolver: zodResolver(createOrganisationSchema),
    defaultValues: {
      name: "",
      slug: "",
      organisationType: "independent_restaurant",
    },
  });

  const orgName = useWatch({ control, name: "name" }) ?? "";

  React.useEffect(() => {
    if (!slugTouched) {
      setValue("slug", toSlug(orgName), { shouldValidate: orgName.length > 0 });
    }
  }, [orgName, slugTouched, setValue]);

  async function onSubmit(values: CreateOrganisationInput) {
    const result = await createOrganisationAction(values);
    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Organisation created and submitted for approval.");
    router.push("/pending-approval");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label id="org-type-label">Organisation type</Label>
        <Controller
          control={control}
          name="organisationType"
          render={({ field }) => (
            <div
              role="radiogroup"
              aria-labelledby="org-type-label"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={field.value === "independent_restaurant"}
                onClick={() => field.onChange("independent_restaurant")}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  field.value === "independent_restaurant"
                    ? "border-accent bg-accent/5 ring-1 ring-accent/20"
                    : "border-border bg-surface hover:bg-muted/50"
                )}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Independent Restaurant
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Single venue or restaurant brand with outlets.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={field.value === "hotel"}
                onClick={() => field.onChange("hotel")}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  field.value === "hotel"
                    ? "border-accent bg-accent/5 ring-1 ring-accent/20"
                    : "border-border bg-surface hover:bg-muted/50"
                )}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Hotel / Hospitality Group
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Multi-outlet hotel property or dining group.
                  </p>
                </div>
              </button>
            </div>
          )}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="orgName">Organisation name</Label>
        <Input
          id="orgName"
          placeholder="Malabar Hospitality Group"
          hasError={Boolean(errors.name)}
          disabled={isSubmitting}
          {...register("name")}
        />
        <FormError message={errors.name?.message} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="orgSlug">Workspace URL slug</Label>
        <div className="flex items-center rounded-lg border border-input bg-surface focus-within:ring-2 focus-within:ring-ring">
          <span className="border-r border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground select-none">
            weblyfy.app/
          </span>
          <input
            id="orgSlug"
            type="text"
            placeholder="malabar-hospitality"
            disabled={isSubmitting}
            className="h-10 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            {...register("slug", {
              onChange: () => setSlugTouched(true),
            })}
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          Lowercase letters, numbers, and hyphens only. Auto-generated from your
          organisation name.
        </p>
        <FormError message={errors.slug?.message} />
      </div>

      <Button
        type="submit"
        className="w-full"
        loading={isSubmitting}
        loadingText="Creating organisation..."
      >
        Register organisation
      </Button>
    </form>
  );
}
