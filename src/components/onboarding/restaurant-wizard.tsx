"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Send,
  Store,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BUSINESS_TYPE_OPTIONS,
  getDocumentRequirements,
  OUTLET_TYPE_OPTIONS,
} from "@/constants/onboarding";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import {
  addressInfoSchema,
  businessInfoSchema,
  fullApplicationSubmitSchema,
  outletItemSchema,
  ownerInfoSchema,
} from "@/lib/validations/onboarding";
import {
  deleteApplicationDocumentAction,
  recordUploadedDocumentAction,
  saveOnboardingDraftAction,
  submitRestaurantApplicationAction,
} from "@/services/onboarding-actions";
import type {
  RestaurantApplication,
  RestaurantApplicationDocument,
  RestaurantApplicationOutlet,
  RestaurantBusinessType,
} from "@/types/database";

const STEPS = [
  { id: 1, title: "Business Info", icon: Building2 },
  { id: 2, title: "Owner Details", icon: User },
  { id: 3, title: "Address", icon: MapPin },
  { id: 4, title: "Outlets", icon: Store },
  { id: 5, title: "Documents", icon: FileText },
  { id: 6, title: "Review & Submit", icon: CheckCircle2 },
] as const;

interface OutletDraft {
  outlet_name: string;
  outlet_type: string;
  phone: string;
  address: string;
  city: string;
  opening_hours: string;
  table_count: string;
}

interface RestaurantWizardProps {
  userId: string;
  userEmail: string;
  userFullName: string;
  initialApplication: RestaurantApplication | null;
  initialOutlets: RestaurantApplicationOutlet[];
  initialDocuments: RestaurantApplicationDocument[];
}

export function RestaurantWizard({
  userId,
  userEmail,
  userFullName,
  initialApplication,
  initialOutlets,
  initialDocuments,
}: RestaurantWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [applicationId, setApplicationId] = React.useState<string | undefined>(
    initialApplication?.id
  );
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [uploadingType, setUploadingType] = React.useState<string | null>(null);
  const [documents, setDocuments] =
    React.useState<RestaurantApplicationDocument[]>(initialDocuments);
  const [stepErrors, setStepErrors] = React.useState<string | null>(null);

  // Step 1
  const [legalName, setLegalName] = React.useState(
    initialApplication?.legal_business_name ?? ""
  );
  const [displayName, setDisplayName] = React.useState(
    initialApplication?.display_name ?? ""
  );
  const [businessType, setBusinessType] =
    React.useState<RestaurantBusinessType>(
      initialApplication?.business_type ?? "independent_restaurant"
    );
  const [businessEmail, setBusinessEmail] = React.useState(
    initialApplication?.business_email || userEmail
  );
  const [businessPhone, setBusinessPhone] = React.useState(
    initialApplication?.business_phone ?? ""
  );
  const [website, setWebsite] = React.useState(
    initialApplication?.website ?? ""
  );
  const [yearEstablished, setYearEstablished] = React.useState(
    initialApplication?.year_established?.toString() ?? ""
  );
  const [businessDescription, setBusinessDescription] = React.useState(
    initialApplication?.business_description ?? ""
  );

  // Step 2
  const [ownerFullName, setOwnerFullName] = React.useState(
    initialApplication?.owner_full_name || userFullName
  );
  const [ownerEmail, setOwnerEmail] = React.useState(
    initialApplication?.owner_email || userEmail
  );
  const [ownerPhone, setOwnerPhone] = React.useState(
    initialApplication?.owner_phone ?? ""
  );
  const [ownerDesignation, setOwnerDesignation] = React.useState(
    initialApplication?.owner_designation || "Owner"
  );
  const [preferredContact, setPreferredContact] = React.useState<
    "email" | "phone" | "whatsapp"
  >(
    (initialApplication?.preferred_contact_method as
      | "email"
      | "phone"
      | "whatsapp") || "email"
  );

  // Step 3
  const [country, setCountry] = React.useState(
    initialApplication?.country || "India"
  );
  const [state, setState] = React.useState(initialApplication?.state ?? "");
  const [city, setCity] = React.useState(initialApplication?.city ?? "");
  const [fullAddress, setFullAddress] = React.useState(
    initialApplication?.full_address ?? ""
  );
  const [postalCode, setPostalCode] = React.useState(
    initialApplication?.postal_code ?? ""
  );

  // Step 4
  const [outlets, setOutlets] = React.useState<OutletDraft[]>(
    initialOutlets.length > 0
      ? initialOutlets.map((o) => ({
          outlet_name: o.outlet_name,
          outlet_type: o.outlet_type,
          phone: o.phone ?? "",
          address: o.address,
          city: o.city,
          opening_hours: o.opening_hours ?? "09:00 AM - 11:00 PM",
          table_count: o.table_count?.toString() ?? "",
        }))
      : [
          {
            outlet_name: "",
            outlet_type: "Dine-in Restaurant",
            phone: "",
            address: "",
            city: "",
            opening_hours: "09:00 AM - 11:00 PM",
            table_count: "",
          },
        ]
  );

  // Step 6
  const [termsAccepted, setTermsAccepted] = React.useState(
    initialApplication?.terms_accepted ?? false
  );
  const [privacyAccepted, setPrivacyAccepted] = React.useState(
    initialApplication?.privacy_accepted ?? false
  );

  const docRequirements = React.useMemo(
    () => getDocumentRequirements(country, businessType),
    [country, businessType]
  );

  function buildPayload() {
    return {
      applicationId,
      legal_business_name: legalName,
      display_name: displayName,
      business_type: businessType,
      business_email: businessEmail,
      business_phone: businessPhone,
      website: website || undefined,
      year_established: yearEstablished ? Number(yearEstablished) : null,
      business_description: businessDescription || undefined,
      owner_full_name: ownerFullName,
      owner_email: ownerEmail,
      owner_phone: ownerPhone,
      owner_designation: ownerDesignation,
      preferred_contact_method: preferredContact,
      country,
      state,
      city,
      full_address: fullAddress,
      postal_code: postalCode,
      outlet_count: outlets.length,
      outlets: outlets.map((o) => ({
        outlet_name: o.outlet_name,
        outlet_type: o.outlet_type,
        phone: o.phone || undefined,
        address: o.address,
        city: o.city,
        opening_hours: o.opening_hours || undefined,
        table_count: o.table_count ? Number(o.table_count) : null,
      })),
      terms_accepted: termsAccepted,
      privacy_accepted: privacyAccepted,
    };
  }

  async function handleSaveDraft(silent = false): Promise<string | undefined> {
    setIsSavingDraft(true);
    const res = await saveOnboardingDraftAction(buildPayload());
    setIsSavingDraft(false);

    if (res.error) {
      if (!silent) toast.error(res.error);
      return undefined;
    }

    if (res.applicationId) {
      setApplicationId(res.applicationId);
    }
    if (!silent) {
      toast.success("Application draft saved.");
    }
    return res.applicationId;
  }

  function validateCurrentStep(): boolean {
    setStepErrors(null);
    const p = buildPayload();

    if (step === 1) {
      const check = businessInfoSchema.safeParse(p);
      if (!check.success) {
        setStepErrors(check.error.issues[0]?.message ?? "Check business info.");
        return false;
      }
    } else if (step === 2) {
      const check = ownerInfoSchema.safeParse(p);
      if (!check.success) {
        setStepErrors(check.error.issues[0]?.message ?? "Check owner details.");
        return false;
      }
    } else if (step === 3) {
      const check = addressInfoSchema.safeParse(p);
      if (!check.success) {
        setStepErrors(check.error.issues[0]?.message ?? "Check address fields.");
        return false;
      }
    } else if (step === 4) {
      for (let i = 0; i < p.outlets.length; i++) {
        const check = outletItemSchema.safeParse(p.outlets[i]);
        if (!check.success) {
          setStepErrors(
            `Outlet #${i + 1}: ${check.error.issues[0]?.message ?? "Invalid"}`
          );
          return false;
        }
      }
    }
    return true;
  }

  async function handleNext() {
    if (!validateCurrentStep()) return;
    // Ensure draft exists in DB before reaching Documents (Step 5)
    if (step === 4 && !applicationId) {
      await handleSaveDraft(true);
    }
    setStep((s) => Math.min(6, s + 1));
  }

  function handleOutletCountChange(newCount: number) {
    const safeCount = Math.max(1, Math.min(25, newCount));
    setOutlets((prev) => {
      if (safeCount === prev.length) return prev;
      if (safeCount < prev.length) return prev.slice(0, safeCount);
      const extras: OutletDraft[] = Array.from(
        { length: safeCount - prev.length },
        () => ({
          outlet_name: "",
          outlet_type: "Dine-in Restaurant",
          phone: businessPhone,
          address: fullAddress,
          city,
          opening_hours: "09:00 AM - 11:00 PM",
          table_count: "",
        })
      );
      return [...prev, ...extras];
    });
  }

  async function handleFileUpload(
    docType: string,
    isRequired: boolean,
    file: File
  ) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    let appId = applicationId;
    if (!appId) {
      appId = await handleSaveDraft(true);
      if (!appId) {
        toast.error("Unable to initialize draft before uploading.");
        return;
      }
    }

    setUploadingType(docType);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${userId}/${appId}/${docType}-${crypto.randomUUID()}-${safeName}`;

    const { error: uploadErr } = await supabase.storage
      .from("application-documents")
      .upload(storagePath, file, { upsert: false });

    if (uploadErr) {
      setUploadingType(null);
      toast.error(uploadErr.message);
      return;
    }

    const recordRes = await recordUploadedDocumentAction({
      applicationId: appId,
      documentType: docType,
      fileName: file.name,
      storagePath,
      mimeType: file.type || "application/octet-stream",
      fileSizeBytes: file.size,
      isRequired,
    });

    setUploadingType(null);

    if (recordRes.error || !recordRes.document) {
      toast.error(recordRes.error ?? "Failed to record uploaded file.");
      return;
    }

    setDocuments((prev) => [
      ...prev,
      recordRes.document as RestaurantApplicationDocument,
    ]);
    toast.success(`${file.name} uploaded securely.`);
  }

  async function handleDeleteDoc(docId: string) {
    const res = await deleteApplicationDocumentAction(docId);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    toast.success("Document removed.");
  }

  async function handleFinalSubmit() {
    setStepErrors(null);
    const payload = buildPayload();
    const check = fullApplicationSubmitSchema.safeParse(payload);
    if (!check.success) {
      setStepErrors(
        check.error.issues[0]?.message ?? "Complete all required fields."
      );
      return;
    }

    setIsSubmitting(true);
    const res = await submitRestaurantApplicationAction(check.data);
    setIsSubmitting(false);

    if (res.error) {
      setStepErrors(res.error);
      toast.error(res.error);
      return;
    }

    toast.success("Restaurant application submitted for verification!");
    router.push("/dashboard/application");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/register/restaurant">
            <WeblyfyLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={isSavingDraft}
              loadingText="Saving..."
              onClick={() => void handleSaveDraft(false)}
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Progress Indicator */}
        <nav aria-label="Onboarding steps" className="mb-8">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-6">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isCurrent = s.id === step;
              const isCompleted = s.id < step;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (s.id < step) setStep(s.id);
                    }}
                    disabled={s.id > step}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors",
                      isCurrent
                        ? "border-accent bg-accent-subtle text-accent"
                        : isCompleted
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                        : "border-border bg-surface text-muted-foreground opacity-70"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{s.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Card Container */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
          {stepErrors && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
            >
              {stepErrors}
            </div>
          )}

          {/* STEP 1: Business Information */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  Step 1 — Business Information
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tell us about your restaurant, hotel, or hospitality brand.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="legalName">Legal business name *</Label>
                  <Input
                    id="legalName"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="Malabar Hospitality Pvt. Ltd."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Display / brand name *</Label>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="The Courtyard Kitchen"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="businessType">Business type *</Label>
                  <select
                    id="businessType"
                    value={businessType}
                    onChange={(e) =>
                      setBusinessType(e.target.value as RestaurantBusinessType)
                    }
                    className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {BUSINESS_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="yearEstablished">Year established</Label>
                  <Input
                    id="yearEstablished"
                    type="number"
                    value={yearEstablished}
                    onChange={(e) => setYearEstablished(e.target.value)}
                    placeholder="2019"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="businessEmail">Business email *</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    placeholder="hello@courtyardkitchen.in"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="businessPhone">Business phone *</Label>
                  <Input
                    id="businessPhone"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website">Website (optional)</Label>
                <Input
                  id="website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://courtyardkitchen.in"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="businessDescription">
                  Business description
                </Label>
                <textarea
                  id="businessDescription"
                  rows={3}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Cuisine focus, service style, or hotel property overview..."
                  className="w-full rounded-lg border border-input bg-surface p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Owner Information */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  Step 2 — Owner Information
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Primary authorised representative for this organisation.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ownerFullName">Owner full name *</Label>
                  <Input
                    id="ownerFullName"
                    value={ownerFullName}
                    onChange={(e) => setOwnerFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ownerDesignation">Designation *</Label>
                  <Input
                    id="ownerDesignation"
                    value={ownerDesignation}
                    onChange={(e) => setOwnerDesignation(e.target.value)}
                    placeholder="Founder / Managing Director"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ownerEmail">Owner email *</Label>
                  <Input
                    id="ownerEmail"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ownerPhone">Owner phone *</Label>
                  <Input
                    id="ownerPhone"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preferredContact">
                  Preferred contact method *
                </Label>
                <select
                  id="preferredContact"
                  value={preferredContact}
                  onChange={(e) =>
                    setPreferredContact(
                      e.target.value as "email" | "phone" | "whatsapp"
                    )
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone Call</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 3: Business Address */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  Step 3 — Business Address
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Registered headquarters or primary venue address.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="country">Country *</Label>
                  <Input
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="state">State *</Label>
                  <Input
                    id="state"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Karnataka"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fullAddress">Full address *</Label>
                <Input
                  id="fullAddress"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="100 Feet Road, Indiranagar"
                />
              </div>

              <div className="max-w-xs space-y-1.5">
                <Label htmlFor="postalCode">Postal / PIN code *</Label>
                <Input
                  id="postalCode"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="560038"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Outlet Information */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-semibold text-foreground">
                    Step 4 — Outlet Information
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    How many outlets does your business currently operate?
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Label htmlFor="outletCount" className="text-xs">
                    Outlets:
                  </Label>
                  <Input
                    id="outletCount"
                    type="number"
                    min={1}
                    max={25}
                    value={outlets.length}
                    onChange={(e) =>
                      handleOutletCountChange(Number(e.target.value) || 1)
                    }
                    className="h-9 w-20"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOutletCountChange(outlets.length + 1)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Outlet
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {outlets.map((outlet, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border bg-muted/30 p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                        Outlet #{idx + 1}
                      </span>
                      {outlets.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setOutlets((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Outlet name *</Label>
                        <Input
                          value={outlet.outlet_name}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? { ...o, outlet_name: e.target.value }
                                  : o
                              )
                            )
                          }
                          placeholder="Indiranagar Flagship"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Outlet type *</Label>
                        <select
                          value={outlet.outlet_type}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? { ...o, outlet_type: e.target.value }
                                  : o
                              )
                            )
                          }
                          className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                        >
                          {OUTLET_TYPE_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label>City *</Label>
                        <Input
                          value={outlet.city}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, city: e.target.value } : o
                              )
                            )
                          }
                          placeholder="Bengaluru"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Phone</Label>
                        <Input
                          value={outlet.phone}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, phone: e.target.value } : o
                              )
                            )
                          }
                          placeholder="+91 80 4123 4567"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Tables (optional)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={outlet.table_count}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? { ...o, table_count: e.target.value }
                                  : o
                              )
                            )
                          }
                          placeholder="24"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Address *</Label>
                        <Input
                          value={outlet.address}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? { ...o, address: e.target.value }
                                  : o
                              )
                            )
                          }
                          placeholder="12th Main, HAL 2nd Stage"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Opening hours</Label>
                        <Input
                          value={outlet.opening_hours}
                          onChange={(e) =>
                            setOutlets((prev) =>
                              prev.map((o, i) =>
                                i === idx
                                  ? { ...o, opening_hours: e.target.value }
                                  : o
                              )
                            )
                          }
                          placeholder="11:00 AM - 11:30 PM"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: Documents & Verification */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  Step 5 — Documents &amp; Verification
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload supporting documents to our private encrypted storage.
                  Requirements shown are configured for{" "}
                  <span className="font-medium text-foreground">{country}</span>{" "}
                  ({BUSINESS_TYPE_OPTIONS.find((b) => b.value === businessType)?.label}).
                </p>
              </div>

              <div className="space-y-3">
                {docRequirements.map((req) => {
                  const uploaded = documents.filter(
                    (d) => d.document_type === req.type
                  );
                  const isUploading = uploadingType === req.type;

                  return (
                    <div
                      key={req.type}
                      className="rounded-xl border border-border bg-muted/30 p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {req.label}
                            </p>
                            <Badge
                              variant={req.required ? "warning" : "secondary"}
                            >
                              {req.required ? "Recommended" : "Optional"}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {req.description}
                          </p>
                        </div>

                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                          {isUploading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-3.5 w-3.5 text-accent" />
                              <span>Upload File</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                            className="sr-only"
                            disabled={isUploading}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                void handleFileUpload(
                                  req.type,
                                  req.required,
                                  file
                                );
                              }
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>

                      {uploaded.length > 0 && (
                        <div className="mt-3 space-y-1.5 border-t border-border pt-3">
                          {uploaded.map((doc) => (
                            <div
                              key={doc.id}
                              className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                                <span className="truncate font-medium">
                                  {doc.file_name}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  ({Math.round(doc.file_size_bytes / 1024)} KB)
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDeleteDoc(doc.id)}
                                className="text-xs text-destructive hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6: Review & Submit */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  Step 6 — Review &amp; Submit
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Verify all details below before submitting to the Weblyfy
                  verification team.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      Business Info
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>{legalName}</p>
                  <p className="text-muted-foreground">
                    Brand: {displayName} ·{" "}
                    {
                      BUSINESS_TYPE_OPTIONS.find(
                        (b) => b.value === businessType
                      )?.label
                    }
                  </p>
                  <p className="text-muted-foreground">
                    {businessEmail} · {businessPhone}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      Owner Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>
                    {ownerFullName} ({ownerDesignation})
                  </p>
                  <p className="text-muted-foreground">{ownerEmail}</p>
                  <p className="text-muted-foreground">
                    {ownerPhone} · Preferred: {preferredContact}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      Business Address
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>{fullAddress}</p>
                  <p className="text-muted-foreground">
                    {city}, {state}, {country} — {postalCode}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      Outlets &amp; Documents
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>{outlets.length} outlet(s) configured</p>
                  <p className="text-muted-foreground">
                    {documents.length} verification document(s) uploaded
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="termsAccepted"
                    checked={termsAccepted}
                    onCheckedChange={(v) => setTermsAccepted(Boolean(v))}
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="termsAccepted"
                    className="text-xs font-normal leading-relaxed text-muted-foreground cursor-pointer"
                  >
                    I accept the Weblyfy Terms and Conditions and confirm that I
                    am authorised to register this hospitality business.
                  </Label>
                </div>

                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="privacyAccepted"
                    checked={privacyAccepted}
                    onCheckedChange={(v) => setPrivacyAccepted(Boolean(v))}
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="privacyAccepted"
                    className="text-xs font-normal leading-relaxed text-muted-foreground cursor-pointer"
                  >
                    I accept the Weblyfy Privacy Policy regarding business and
                    verification document processing.
                  </Label>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => {
                setStepErrors(null);
                setStep((s) => Math.max(1, s - 1));
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 6 ? (
              <Button type="button" onClick={() => void handleNext()}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                loading={isSubmitting}
                loadingText="Submitting application..."
                onClick={() => void handleFinalSubmit()}
              >
                <Send className="h-4 w-4" />
                Submit Application
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
