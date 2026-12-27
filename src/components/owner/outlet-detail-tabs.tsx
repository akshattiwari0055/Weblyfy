"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Palette,
  Phone,
  Plus,
  Save,
  Settings,
  Sliders,
  Store,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { BrandImageUploader } from "@/components/owner/brand-image-uploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";
import { OWNER_OUTLET_TYPES } from "@/lib/validations/owner";
import {
  updateOutletBrandingAction,
  updateOutletGeneralAction,
  updateOutletHoursAction,
  updateOutletPreferencesAction,
} from "@/services/owner-actions";
import type {
  OutletBusinessHour,
  OutletSettings,
  OutletTimeSlot,
  RestaurantOutlet,
} from "@/types/database";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const TABS = [
  { id: "overview", label: "Overview", icon: Store },
  { id: "general", label: "General Settings", icon: Settings },
  { id: "hours", label: "Operating Hours", icon: Clock },
  { id: "preferences", label: "Preferences", icon: Sliders },
  { id: "branding", label: "Branding", icon: Palette },
] as const;

interface OutletDetailTabsProps {
  outlet: RestaurantOutlet;
  hours: OutletBusinessHour[];
  settings: OutletSettings | null;
}

export function OutletDetailTabs({
  outlet,
  hours,
  settings,
}: OutletDetailTabsProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<(typeof TABS)[number]["id"]>("overview");
  const [isSaving, setIsSaving] = React.useState(false);

  // General state
  const [name, setName] = React.useState(outlet.name);
  const [outletType, setOutletType] = React.useState(
    outlet.outlet_type || "Fine Dining"
  );
  const [description, setDescription] = React.useState(outlet.description ?? "");
  const [phone, setPhone] = React.useState(outlet.phone ?? "");
  const [email, setEmail] = React.useState(outlet.email ?? "");
  const [address, setAddress] = React.useState(outlet.address ?? "");
  const [city, setCity] = React.useState(outlet.city ?? "");
  const [state, setState] = React.useState(outlet.state ?? "");
  const [postalCode, setPostalCode] = React.useState(outlet.postal_code ?? "");
  const [tableCount, setTableCount] = React.useState(outlet.table_count ?? 0);

  // Hours state (7 days)
  const [days, setDays] = React.useState<
    { day_of_week: number; is_open: boolean; slots: OutletTimeSlot[] }[]
  >(() =>
    DAY_NAMES.map((_, idx) => {
      const found = hours.find((h) => h.day_of_week === idx);
      return {
        day_of_week: idx,
        is_open: found?.is_open ?? true,
        slots:
          found?.slots && found.slots.length > 0
            ? found.slots
            : [{ open: "09:00", close: "23:00" }],
      };
    })
  );
  const [closedDates, setClosedDates] = React.useState<string[]>(
    settings?.special_closed_dates ?? []
  );
  const [newClosedDate, setNewClosedDate] = React.useState("");

  // Preferences state
  const [currency, setCurrency] = React.useState<
    "INR" | "USD" | "EUR" | "GBP" | "AED"
  >(
    (settings?.default_currency as "INR" | "USD" | "EUR" | "GBP" | "AED") ||
      "INR"
  );
  const [timezone, setTimezone] = React.useState(
    settings?.timezone || outlet.timezone || "Asia/Kolkata"
  );
  const [language, setLanguage] = React.useState<
    "en" | "hi" | "ta" | "te" | "kn" | "mr"
  >((settings?.language as "en" | "hi" | "ta" | "te" | "kn" | "mr") || "en");
  const [taxLabel, setTaxLabel] = React.useState(settings?.tax_label || "GST");
  const [taxPct, setTaxPct] = React.useState(
    Number(settings?.tax_percentage ?? 5)
  );
  const [svcEnabled, setSvcEnabled] = React.useState(
    settings?.service_charge_enabled ?? false
  );
  const [svcPct, setSvcPct] = React.useState(
    Number(settings?.service_charge_percentage ?? 0)
  );

  // Branding state
  const [logoUrl, setLogoUrl] = React.useState<string | null>(
    outlet.logo_url ?? null
  );
  const [coverUrl, setCoverUrl] = React.useState<string | null>(
    outlet.cover_image_url ?? null
  );
  const [accentColor, setAccentColor] = React.useState(
    outlet.accent_color || "#E62E4D"
  );

  async function saveGeneral(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateOutletGeneralAction(outlet.id, {
      name,
      outlet_type: outletType,
      description,
      phone,
      email,
      address,
      city,
      state,
      postal_code: postalCode,
      table_count: Number(tableCount) || 0,
    });
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("General settings updated.");
    router.refresh();
  }

  async function saveHours() {
    setIsSaving(true);
    const res = await updateOutletHoursAction(outlet.id, {
      days,
      special_closed_dates: closedDates,
    });
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Operating hours saved.");
    router.refresh();
  }

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateOutletPreferencesAction(outlet.id, {
      default_currency: currency,
      timezone,
      language,
      tax_label: taxLabel,
      tax_percentage: Number(taxPct) || 0,
      service_charge_enabled: svcEnabled,
      service_charge_percentage: Number(svcPct) || 0,
    });
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Restaurant preferences saved.");
    router.refresh();
  }

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateOutletBrandingAction(outlet.id, {
      logo_url: logoUrl,
      cover_image_url: coverUrl,
      accent_color: accentColor,
    });
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Outlet branding saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/dashboard/outlets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Outlets
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              {outlet.name}
            </h1>
            <Badge
              variant={outlet.status === "active" ? "success" : "secondary"}
            >
              {outlet.status}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {outlet.outlet_type || "Fine Dining"} Â· Slug: /{outlet.slug}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "border-[#E62E4D] bg-[#E62E4D]/10 text-[#E62E4D]"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-foreground">
              Outlet Details &amp; Contact
            </h2>
            <p className="text-muted-foreground">
              {outlet.description || "No description provided."}
            </p>
            <div className="space-y-2 pt-2">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#E62E4D]" />
                <span>{outlet.phone || "No phone"}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#E62E4D]" />
                <span>
                  {[outlet.address, outlet.city, outlet.state, outlet.postal_code]
                    .filter(Boolean)
                    .join(", ") || "No address"}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-foreground">
              Operational Snapshot
            </h2>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-muted-foreground">Tables</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {outlet.table_count ?? 0}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-muted-foreground">Currency &amp; Tax</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {currency} Â· {taxPct}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: General Settings */}
      {tab === "general" && (
        <form
          onSubmit={saveGeneral}
          className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Outlet name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Outlet type</Label>
              <select
                value={outletType}
                onChange={(e) => setOutletType(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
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
            <Label>Description</Label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-input bg-surface p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tables</Label>
              <Input
                type="number"
                min={0}
                value={tableCount}
                onChange={(e) => setTableCount(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Address</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Postal code</Label>
              <Input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              loading={isSaving}
              className="bg-[#E62E4D] text-white"
            >
              <Save className="h-4 w-4" />
              Save General Settings
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: Operating Hours */}
      {tab === "hours" && (
        <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-6">
          <div className="space-y-3">
            {days.map((day, dIdx) => (
              <div
                key={day.day_of_week}
                className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-[140px]">
                  <Checkbox
                    checked={day.is_open}
                    onCheckedChange={(v) =>
                      setDays((prev) =>
                        prev.map((d, i) =>
                          i === dIdx ? { ...d, is_open: Boolean(v) } : d
                        )
                      )
                    }
                  />
                  <span className="text-sm font-medium">
                    {DAY_NAMES[day.day_of_week]}
                  </span>
                </div>

                {day.is_open ? (
                  <div className="flex-1 space-y-2">
                    {day.slots.map((slot, sIdx) => (
                      <div key={sIdx} className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={slot.open}
                          onChange={(e) =>
                            setDays((prev) =>
                              prev.map((d, i) =>
                                i === dIdx
                                  ? {
                                      ...d,
                                      slots: d.slots.map((sl, j) =>
                                        j === sIdx
                                          ? { ...sl, open: e.target.value }
                                          : sl
                                      ),
                                    }
                                  : d
                              )
                            )
                          }
                          className="h-9 w-32"
                        />
                        <span className="text-xs text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={slot.close}
                          onChange={(e) =>
                            setDays((prev) =>
                              prev.map((d, i) =>
                                i === dIdx
                                  ? {
                                      ...d,
                                      slots: d.slots.map((sl, j) =>
                                        j === sIdx
                                          ? { ...sl, close: e.target.value }
                                          : sl
                                      ),
                                    }
                                  : d
                              )
                            )
                          }
                          className="h-9 w-32"
                        />
                        {day.slots.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDays((prev) =>
                                prev.map((d, i) =>
                                  i === dIdx
                                    ? {
                                        ...d,
                                        slots: d.slots.filter(
                                          (_, j) => j !== sIdx
                                        ),
                                      }
                                    : d
                                )
                              )
                            }
                            className="text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setDays((prev) =>
                          prev.map((d, i) =>
                            i === dIdx
                              ? {
                                  ...d,
                                  slots: [
                                    ...d.slots,
                                    { open: "18:00", close: "23:00" },
                                  ],
                                }
                              : d
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E62E4D] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Add split shift slot
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Closed</span>
                )}
              </div>
            ))}
          </div>

          {/* Special Closed Days */}
          <div className="space-y-3 border-t border-border pt-5">
            <h3 className="text-sm font-semibold">Special Closed Days</h3>
            <div className="flex items-center gap-2 max-w-xs">
              <Input
                type="date"
                value={newClosedDate}
                onChange={(e) => setNewClosedDate(e.target.value)}
                className="h-9"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!newClosedDate || closedDates.includes(newClosedDate))
                    return;
                  setClosedDates((prev) => [...prev, newClosedDate]);
                  setNewClosedDate("");
                }}
              >
                Add
              </Button>
            </div>
            {closedDates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {closedDates.map((d) => (
                  <Badge key={d} variant="secondary" className="gap-1.5">
                    {d}
                    <button
                      type="button"
                      onClick={() =>
                        setClosedDates((prev) => prev.filter((x) => x !== d))
                      }
                      className="text-destructive cursor-pointer"
                    >
                      Ã—
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              loading={isSaving}
              onClick={() => void saveHours()}
              className="bg-[#E62E4D] text-white"
            >
              <Save className="h-4 w-4" />
              Save Operating Hours
            </Button>
          </div>
        </div>
      )}

      {/* TAB 4: Preferences */}
      {tab === "preferences" && (
        <form
          onSubmit={savePreferences}
          className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Default currency</Label>
              <select
                value={currency}
                onChange={(e) =>
                  setCurrency(
                    e.target.value as "INR" | "USD" | "EUR" | "GBP" | "AED"
                  )
                }
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                <option value="INR">INR (â‚¹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (â‚¬)</option>
                <option value="GBP">GBP (Â£)</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Language</Label>
              <select
                value={language}
                onChange={(e) =>
                  setLanguage(
                    e.target.value as "en" | "hi" | "ta" | "te" | "kn" | "mr"
                  )
                }
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="kn">Kannada</option>
                <option value="mr">Marathi</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Tax label</Label>
              <Input
                value={taxLabel}
                onChange={(e) => setTaxLabel(e.target.value)}
                placeholder="GST"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tax percentage (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={taxPct}
                onChange={(e) => setTaxPct(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-4">
            <Checkbox
              id="svcEnabled"
              checked={svcEnabled}
              onCheckedChange={(v) => setSvcEnabled(Boolean(v))}
            />
            <Label htmlFor="svcEnabled" className="cursor-pointer">
              Enable service charge
            </Label>
            {svcEnabled && (
              <Input
                type="number"
                step="0.5"
                value={svcPct}
                onChange={(e) => setSvcPct(Number(e.target.value) || 0)}
                className="ml-auto h-9 w-28"
                placeholder="%"
              />
            )}
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              loading={isSaving}
              className="bg-[#E62E4D] text-white"
            >
              <Save className="h-4 w-4" />
              Save Preferences
            </Button>
          </div>
        </form>
      )}

      {/* TAB 5: Branding */}
      {tab === "branding" && (
        <form
          onSubmit={saveBranding}
          className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="md:col-span-4">
              <BrandImageUploader
                organisationId={outlet.organisation_id}
                folder={`outlets/${outlet.id}/logo`}
                label="Outlet Logo"
                value={logoUrl}
                onChange={setLogoUrl}
              />
            </div>
            <div className="md:col-span-8">
              <BrandImageUploader
                organisationId={outlet.organisation_id}
                folder={`outlets/${outlet.id}/cover`}
                label="Outlet Cover Image"
                value={coverUrl}
                onChange={setCoverUrl}
                aspect="wide"
              />
            </div>
          </div>

          <div className="max-w-xs space-y-1.5">
            <Label>Outlet accent colour</Label>
            <Input
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              loading={isSaving}
              className="bg-[#E62E4D] text-white"
            >
              <Save className="h-4 w-4" />
              Save Branding
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
