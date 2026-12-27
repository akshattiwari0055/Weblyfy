"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarCheck,
  Check,
  Coffee,
  Croissant,
  CupSoda,
  MessageSquare,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Upload,
  Utensils,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_LITE_HOURS,
  INTERACTION_MODE_OPTIONS,
  LITE_BUSINESS_TYPES,
  WEEKDAY_NAMES,
  type InteractionMode,
  type LiteBusinessHourInput,
  type LiteBusinessType,
} from "@/constants/lite";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { playBubbleClickSound } from "@/lib/utils/ui-sound";
import { createLiteBusinessAction } from "@/services/lite-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TYPE_ICONS: Record<LiteBusinessType, React.ComponentType<{ className?: string }>> = {
  cafe: Coffee,
  bakery: Croissant,
  grocery: ShoppingCart,
  juice_shop: CupSoda,
  food_stall: Store,
  home_kitchen: Utensils,
  salon: Scissors,
  repair_shop: Wrench,
  clothing_store: Shirt,
  local_services: Briefcase,
  other: Sparkles,
};

const INTERACTION_ICONS: Record<InteractionMode, React.ComponentType<{ className?: string }>> = {
  ordering: ShoppingBag,
  booking: CalendarCheck,
  both: Sparkles,
  enquiry: MessageSquare,
};

export function LiteBusinessWizard({
  defaultOwnerName,
  defaultEmail,
}: {
  defaultOwnerName: string;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2 | 3 | 4 | 5>(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);

  const [businessType, setBusinessType] = React.useState<LiteBusinessType>("cafe");
  const [interactionMode, setInteractionMode] = React.useState<InteractionMode>("ordering");

  const [businessName, setBusinessName] = React.useState("");
  const [ownerName, setOwnerName] = React.useState(defaultOwnerName);
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState(defaultEmail);
  const [description, setDescription] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [city, setCity] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [hours, setHours] = React.useState<LiteBusinessHourInput[]>(DEFAULT_LITE_HOURS);

  function selectType(val: LiteBusinessType) {
    setBusinessType(val);
    const meta = LITE_BUSINESS_TYPES.find((t) => t.value === val);
    if (meta) setInteractionMode(meta.defaultInteraction);
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo image must be under 2 MB.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Storage is unavailable right now.");
      return;
    }

    setUploadingLogo(true);
    const ext = file.name.split(".").pop() || "png";
    const filePath = `lite-logos/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("business-assets")
      .upload(filePath, file, { upsert: true });

    setUploadingLogo(false);
    if (error) {
      toast.error("Logo upload skipped (storage bucket not ready). You can add it later.");
      return;
    }

    const { data: pub } = supabase.storage
      .from("business-assets")
      .getPublicUrl(filePath);
    if (pub?.publicUrl) {
      setLogoUrl(pub.publicUrl);
      toast.success("Logo uploaded!");
    }
  }

  function nextFromStep3() {
    if (businessName.trim().length < 2) {
      toast.error("Please enter your business name.");
      return;
    }
    if (ownerName.trim().length < 2) {
      toast.error("Please enter your name.");
      return;
    }
    if (phone.trim().length < 6) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    if (!email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (address.trim().length < 3 || city.trim().length < 2 || postalCode.trim().length < 3) {
      toast.error("Please complete your business address, city, and postal code.");
      return;
    }
    setStep(4);
  }

  async function handleCreateBusiness() {
    if (submitting) return;
    setSubmitting(true);
    const res = await createLiteBusinessAction({
      businessType,
      interactionMode,
      businessName,
      ownerName,
      phone,
      email,
      description,
      address,
      city,
      postalCode,
      logoUrl,
      hours,
    });
    setSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Your Weblyfy Lite business is ready!");
    router.push("/dashboard/lite");
    router.refresh();
  }

  const selectedTypeMeta = LITE_BUSINESS_TYPES.find((t) => t.value === businessType);
  const selectedInteractionMeta = INTERACTION_MODE_OPTIONS.find(
    (m) => m.value === interactionMode
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
          <span>Step {step} of 5</span>
          <span>
            {step === 1 && "Business Type"}
            {step === 2 && "Customer Interaction"}
            {step === 3 && "Business Details"}
            {step === 4 && "Opening Hours"}
            {step === 5 && "Review & Launch"}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className={cn(
                "h-1.5 rounded-full transition-colors",
                n <= step ? "bg-[#E62E4D]" : "bg-[#E5E7EB]"
              )}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Business Type */}
      {step === 1 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">
              What kind of business do you run?
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              We will tailor your simple Weblyfy Lite dashboard automatically.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {LITE_BUSINESS_TYPES.map((item) => {
              const Icon = TYPE_ICONS[item.value];
              const active = businessType === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    playBubbleClickSound();
                    selectType(item.value);
                  }}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 text-left transition",
                    active
                      ? "border-[#E62E4D] bg-[#FFF1F3] ring-1 ring-[#E62E4D]"
                      : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1]"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-lg p-2 shrink-0",
                      active ? "bg-[#E62E4D] text-white" : "bg-[#F8FAFC] text-[#64748B]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{item.label}</p>
                    <p className="text-xs text-[#64748B]">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Link
              href="/register/restaurant"
              className="text-xs font-medium text-[#64748B] hover:text-[#111827]"
            >
              Running a full hotel or restaurant? Use Weblyfy Pro →
            </Link>
            <Button onClick={() => setStep(2)}>
              Continue <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Interaction Mode */}
      {step === 2 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">
              How will customers interact with you?
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Choose what appears on your public Weblyfy page. You can change this anytime.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {INTERACTION_MODE_OPTIONS.map((opt) => {
              const Icon = INTERACTION_ICONS[opt.value];
              const active = interactionMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    playBubbleClickSound();
                    setInteractionMode(opt.value);
                  }}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4 text-left transition",
                    active
                      ? "border-[#E62E4D] bg-[#FFF1F3] ring-1 ring-[#E62E4D]"
                      : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1]"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-lg p-2 shrink-0",
                      active ? "bg-[#E62E4D] text-white" : "bg-[#F8FAFC] text-[#64748B]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{opt.label}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{opt.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStep(3)}>
              Continue <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Basic Business Details */}
      {step === 3 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">Tell us about your business</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Only essential details — no complicated tax or enterprise settings required.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Business Name *</Label>
              <Input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="E.g. Brew & Bloom Café"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Owner Name *</Label>
              <Input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone Number *</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Business Email *</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Short Description (optional)</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Freshly baked breads, artisanal coffee, and local treats"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Business Address *</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 12, MG Road"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>City *</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Postal Code *</Label>
              <Input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="560001"
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Business Logo (optional)</Label>
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F5F9]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? "Uploading..." : "Upload Logo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleLogoUpload(e)}
                  />
                </label>
                {logoUrl && (
                  <span className="text-xs font-medium text-emerald-700">
                    Logo attached
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
            <Button onClick={nextFromStep3}>
              Continue <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Business Hours */}
      {step === 4 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">Weekly Opening Hours</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Let customers know when you are open or closed.
            </p>
          </div>

          <div className="divide-y divide-[#E5E7EB] rounded-xl border border-[#E5E7EB]">
            {hours.map((hr, idx) => (
              <div
                key={hr.dayOfWeek}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <label className="flex items-center gap-2.5 font-medium text-[#111827] min-w-[130px]">
                  <input
                    type="checkbox"
                    checked={hr.isOpen}
                    onChange={(e) => {
                      const copy = [...hours];
                      copy[idx] = { ...hr, isOpen: e.target.checked };
                      setHours(copy);
                    }}
                  />
                  <span>{WEEKDAY_NAMES[hr.dayOfWeek]}</span>
                </label>

                {hr.isOpen ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={hr.openTime}
                      onChange={(e) => {
                        const copy = [...hours];
                        copy[idx] = { ...hr, openTime: e.target.value };
                        setHours(copy);
                      }}
                      className="h-8 w-32 text-xs"
                    />
                    <span className="text-xs text-[#64748B]">to</span>
                    <Input
                      type="time"
                      value={hr.closeTime}
                      onChange={(e) => {
                        const copy = [...hours];
                        copy[idx] = { ...hr, closeTime: e.target.value };
                        setHours(copy);
                      }}
                      className="h-8 w-32 text-xs"
                    />
                  </div>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#64748B]">
                    Closed
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(3)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStep(5)}>
              Review <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 5: Review & Create */}
      {step === 5 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">
              Review &amp; Launch Your Business
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Everything looks good? Launch your Weblyfy Lite workspace in one click.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 text-sm">
            <div>
              <p className="text-xs text-[#64748B]">Business Type</p>
              <p className="font-semibold text-[#111827]">{selectedTypeMeta?.label}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Customer Interaction</p>
              <p className="font-semibold text-[#111827]">{selectedInteractionMeta?.label}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Business Name</p>
              <p className="font-semibold text-[#111827]">{businessName}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Owner</p>
              <p className="font-semibold text-[#111827]">{ownerName}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Contact</p>
              <p className="text-[#111827]">{phone} • {email}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Location</p>
              <p className="text-[#111827]">{address}, {city} {postalCode}</p>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(4)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
            <Button disabled={submitting} onClick={() => void handleCreateBusiness()}>
              <Check className="mr-1.5 h-4 w-4" />
              {submitting ? "Creating Business..." : "Create My Business"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
