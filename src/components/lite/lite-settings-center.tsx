"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CalendarCheck,
  Clock,
  ExternalLink,
  LogOut,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  INTERACTION_MODE_OPTIONS,
  WEEKDAY_NAMES,
  type InteractionMode,
} from "@/constants/lite";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/services/auth-actions";
import {
  saveLiteBookingRulesAction,
  saveLiteFulfilmentSettingsAction,
} from "@/services/lite-ordering-actions";
import {
  deleteLiteHolidayExceptionAction,
  saveLiteBusinessInfoAction,
  saveLiteHolidayExceptionAction,
  saveLiteNotificationPrefsAction,
} from "@/services/lite-ops-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SectionKey =
  | "business"
  | "hours"
  | "orders"
  | "bookings"
  | "notifications"
  | "account";

export function LiteSettingsCenter({
  organisation,
  settings,
  branding,
  rules,
  exceptions,
  profile,
  email,
  onlineGatewayConfigured,
}: {
  organisation: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    phone: string | null;
    email: string | null;
    full_address: string | null;
    city: string | null;
    postal_code: string | null;
    website: string | null;
    business_type: string;
    interaction_mode: string;
  };
  settings: Record<string, unknown> | null;
  branding: Record<string, unknown> | null;
  rules: Record<string, unknown> | null;
  exceptions: Array<Record<string, unknown>>;
  profile: { full_name?: string | null } | null;
  email: string;
  onlineGatewayConfigured: boolean;
}) {
  const router = useRouter();
  const showOrdering =
    organisation.interaction_mode === "ordering" ||
    organisation.interaction_mode === "both";
  const showBooking =
    organisation.interaction_mode === "booking" ||
    organisation.interaction_mode === "both";

  const [section, setSection] = React.useState<SectionKey>("business");
  const [saving, setSaving] = React.useState(false);

  // Business Info
  const [name, setName] = React.useState(organisation.name);
  const [interactionMode, setInteractionMode] = React.useState<InteractionMode>(
    (organisation.interaction_mode as InteractionMode) || "ordering"
  );
  const [description, setDescription] = React.useState(
    organisation.description ?? ""
  );
  const [phone, setPhone] = React.useState(organisation.phone ?? "");
  const [bizEmail, setBizEmail] = React.useState(organisation.email ?? "");
  const [address, setAddress] = React.useState(organisation.full_address ?? "");
  const [city, setCity] = React.useState(organisation.city ?? "");
  const [postalCode, setPostalCode] = React.useState(
    organisation.postal_code ?? ""
  );
  const [website, setWebsite] = React.useState(organisation.website ?? "");
  const [whatsappEnabled, setWhatsappEnabled] = React.useState(
    (settings?.whatsapp_enabled as boolean | undefined) ?? false
  );
  const [whatsappNumber, setWhatsappNumber] = React.useState(
    (settings?.whatsapp_number as string | undefined) ?? ""
  );
  const [instagramUrl, setInstagramUrl] = React.useState(
    (branding?.instagram_url as string | undefined) ?? ""
  );
  const [facebookUrl, setFacebookUrl] = React.useState(
    (branding?.facebook_url as string | undefined) ?? ""
  );

  // Hours & Booking Rules
  const [workingDays, setWorkingDays] = React.useState<number[]>(
    (rules?.working_days as number[] | undefined) ?? [1, 2, 3, 4, 5, 6]
  );
  const [openTime, setOpenTime] = React.useState(
    (rules?.open_time as string | undefined) ?? "09:00"
  );
  const [closeTime, setCloseTime] = React.useState(
    (rules?.close_time as string | undefined) ?? "20:00"
  );
  const [breakStart, setBreakStart] = React.useState(
    (rules?.break_start as string | undefined) ?? ""
  );
  const [breakEnd, setBreakEnd] = React.useState(
    (rules?.break_end as string | undefined) ?? ""
  );
  const [slotDuration, setSlotDuration] = React.useState(
    String((rules?.slot_duration_minutes as number | undefined) ?? 30)
  );
  const [maxPerSlot, setMaxPerSlot] = React.useState(
    String((rules?.max_bookings_per_slot as number | undefined) ?? 1)
  );
  const [advanceDays, setAdvanceDays] = React.useState(
    String((rules?.advance_booking_days as number | undefined) ?? 14)
  );
  const [minNotice, setMinNotice] = React.useState(
    String((rules?.min_notice_minutes as number | undefined) ?? 60)
  );
  const [bufferMins, setBufferMins] = React.useState(
    String((rules?.buffer_minutes as number | undefined) ?? 0)
  );
  const [autoConfirm, setAutoConfirm] = React.useState(
    (settings?.booking_auto_confirm as boolean | undefined) ?? false
  );
  const [cancelHours, setCancelHours] = React.useState(
    String((settings?.booking_cancellation_hours as number | undefined) ?? 2)
  );

  // Holiday Exception
  const [holidayDate, setHolidayDate] = React.useState("");
  const [holidayReason, setHolidayReason] = React.useState("");

  // Order settings
  const [pickupEnabled, setPickupEnabled] = React.useState(
    (settings?.pickup_enabled as boolean | undefined) ?? true
  );
  const [deliveryEnabled, setDeliveryEnabled] = React.useState(
    (settings?.delivery_enabled as boolean | undefined) ?? false
  );
  const [dineInEnabled, setDineInEnabled] = React.useState(
    (settings?.dine_in_enabled as boolean | undefined) ?? false
  );
  const [prepMinutes, setPrepMinutes] = React.useState(
    String((settings?.estimated_prep_minutes as number | undefined) ?? 20)
  );
  const [deliveryFee, setDeliveryFee] = React.useState(
    String((settings?.delivery_fee as number | undefined) ?? 0)
  );
  const [packingCharge, setPackingCharge] = React.useState(
    String((settings?.packing_charge as number | undefined) ?? 0)
  );
  const [freeDeliveryAbove, setFreeDeliveryAbove] = React.useState(
    settings?.free_delivery_above != null
      ? String(settings.free_delivery_above)
      : ""
  );
  const [pickupInstructions, setPickupInstructions] = React.useState(
    (settings?.pickup_instructions as string | undefined) ?? ""
  );
  const [taxPct, setTaxPct] = React.useState(
    String((settings?.tax_percentage as number | undefined) ?? 0)
  );
  const [payAtShop, setPayAtShop] = React.useState(
    (settings?.pay_at_shop_enabled as boolean | undefined) ?? true
  );
  const [codEnabled, setCodEnabled] = React.useState(
    (settings?.cod_enabled as boolean | undefined) ?? true
  );
  const [onlineEnabled, setOnlineEnabled] = React.useState(
    (settings?.online_payment_enabled as boolean | undefined) ?? false
  );

  // Notification Prefs
  const rawPrefs = (settings?.notification_preferences as Record<string, boolean> | undefined) ?? {};
  const [notifNewOrder, setNotifNewOrder] = React.useState(rawPrefs.new_order ?? true);
  const [notifNewBooking, setNotifNewBooking] = React.useState(rawPrefs.new_booking ?? true);
  const [notifCancels, setNotifCancels] = React.useState(rawPrefs.cancellations ?? true);
  const [notifPayments, setNotifPayments] = React.useState(rawPrefs.payments ?? true);
  const [notifSound, setNotifSound] = React.useState(rawPrefs.sound ?? true);

  async function handleSaveBusinessInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveLiteBusinessInfoAction({
      name,
      interaction_mode: interactionMode,
      description,
      phone,
      email: bizEmail,
      address,
      city,
      postal_code: postalCode,
      website,
      whatsapp_enabled: whatsappEnabled,
      whatsapp_number: whatsappNumber,
      instagram_url: instagramUrl,
      facebook_url: facebookUrl,
    });
    setSaving(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Business information saved.");
      router.refresh();
    }
  }

  async function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveLiteBookingRulesAction({
      working_days: workingDays,
      open_time: openTime,
      close_time: closeTime,
      break_start: breakStart,
      break_end: breakEnd,
      slot_duration_minutes: Number(slotDuration),
      max_bookings_per_slot: Number(maxPerSlot),
      advance_booking_days: Number(advanceDays),
      min_notice_minutes: Number(minNotice),
      buffer_minutes: Number(bufferMins),
      booking_auto_confirm: autoConfirm,
      booking_cancellation_hours: Number(cancelHours),
    });
    setSaving(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Hours & booking rules saved.");
      router.refresh();
    }
  }

  async function handleAddHoliday() {
    if (!holidayDate) return;
    const res = await saveLiteHolidayExceptionAction({
      exceptionDate: holidayDate,
      reason: holidayReason,
    });
    if (res.error) toast.error(res.error);
    else {
      toast.success("Holiday closure added.");
      setHolidayDate("");
      setHolidayReason("");
      router.refresh();
    }
  }

  async function handleSaveOrderSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveLiteFulfilmentSettingsAction({
      pickup_enabled: pickupEnabled,
      delivery_enabled: deliveryEnabled,
      dine_in_enabled: dineInEnabled,
      pickup_instructions: pickupInstructions,
      estimated_prep_minutes: Number(prepMinutes),
      delivery_fee: Number(deliveryFee),
      packing_charge: Number(packingCharge),
      free_delivery_above:
        freeDeliveryAbove === "" ? null : Number(freeDeliveryAbove),
      tax_percentage: Number(taxPct),
      pay_at_shop_enabled: payAtShop,
      cod_enabled: codEnabled,
      online_payment_enabled: onlineEnabled,
    });
    setSaving(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Order settings saved.");
      router.refresh();
    }
  }

  async function handleSaveNotifs(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveLiteNotificationPrefsAction({
      new_order: notifNewOrder,
      new_booking: notifNewBooking,
      cancellations: notifCancels,
      payments: notifPayments,
      sound: notifSound,
    });
    setSaving(false);
    if (res.error) toast.error(res.error);
    else toast.success("Notification preferences saved.");
  }

  const tabs: Array<{ key: SectionKey; label: string; icon: React.ElementType }> = [
    { key: "business", label: "Business Info", icon: Building2 },
    { key: "hours", label: "Hours & Holidays", icon: Clock },
    ...(showOrdering
      ? [{ key: "orders" as const, label: "Order Settings", icon: ShoppingBag }]
      : []),
    ...(showBooking
      ? [{ key: "bookings" as const, label: "Booking Settings", icon: CalendarCheck }]
      : []),
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "account", label: "Account", icon: User },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            Business Settings
          </h1>
          <p className="text-xs text-[#64748B]">
            Configure your storefront, hours, orders, bookings, and alerts.
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/business-page/appearance">
            Logo, Cover &amp; Theme <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSection(t.key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                active
                  ? "bg-[#111827] text-white dark:bg-[#E62E4D]"
                  : "border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] text-[#64748B]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {section === "business" && (
        <form
          onSubmit={handleSaveBusinessInfo}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Business Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Phone Number</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Business Email</Label>
              <Input value={bizEmail} onChange={(e) => setBizEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Website</Label>
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Customer Interaction Mode</Label>
              <select
                value={interactionMode}
                onChange={(e) => setInteractionMode(e.target.value as InteractionMode)}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {INTERACTION_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Address</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Postal Code</Label>
              <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 border-t border-[#E5E7EB] dark:border-[#263244] pt-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={whatsappEnabled}
                  onChange={(e) => setWhatsappEnabled(e.target.checked)}
                />
                Enable WhatsApp Chat Button
              </label>
              {whatsappEnabled && (
                <Input
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              )}
            </div>
            <div className="space-y-2">
              <Input
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="Instagram URL"
              />
              <Input
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="Facebook URL"
              />
            </div>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Business Information"}
          </Button>
        </form>
      )}

      {(section === "hours" || section === "bookings") && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveRules}
            className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <h2 className="text-sm font-bold">
              {section === "hours" ? "Working Days & Hours" : "Booking Slot Configuration"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_NAMES.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    setWorkingDays((prev) =>
                      prev.includes(idx)
                        ? prev.filter((x) => x !== idx)
                        : [...prev, idx].sort()
                    )
                  }
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                    workingDays.includes(idx)
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E7EB] text-[#64748B]"
                  )}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label>Open Time</Label>
                <Input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Close Time</Label>
                <Input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Break Start</Label>
                <Input type="time" value={breakStart} onChange={(e) => setBreakStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Break End</Label>
                <Input type="time" value={breakEnd} onChange={(e) => setBreakEnd(e.target.value)} />
              </div>
            </div>
            {showBooking && (
              <div className="grid gap-3 sm:grid-cols-3 border-t border-[#E5E7EB] dark:border-[#263244] pt-4">
                <div className="space-y-1">
                  <Label>Slot Duration (mins)</Label>
                  <Input type="number" value={slotDuration} onChange={(e) => setSlotDuration(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Slot Capacity</Label>
                  <Input type="number" value={maxPerSlot} onChange={(e) => setMaxPerSlot(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Buffer (mins)</Label>
                  <Input type="number" value={bufferMins} onChange={(e) => setBufferMins(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Advance Window (days)</Label>
                  <Input type="number" value={advanceDays} onChange={(e) => setAdvanceDays(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Min Notice (mins)</Label>
                  <Input type="number" value={minNotice} onChange={(e) => setMinNotice(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Cancel Policy (hours)</Label>
                  <Input type="number" value={cancelHours} onChange={(e) => setCancelHours(e.target.value)} />
                </div>
                <label className="flex items-center gap-2 text-sm sm:col-span-3">
                  <input
                    type="checkbox"
                    checked={autoConfirm}
                    onChange={(e) => setAutoConfirm(e.target.checked)}
                  />
                  Auto-confirm new bookings
                </label>
              </div>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Schedule"}
            </Button>
          </form>

          <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4">
            <h2 className="text-sm font-bold">Holidays &amp; Special Closures</h2>
            <div className="flex flex-wrap gap-2">
              <Input
                type="date"
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
                className="w-44"
              />
              <Input
                value={holidayReason}
                onChange={(e) => setHolidayReason(e.target.value)}
                placeholder="Reason (e.g., Diwali Holiday)"
                className="flex-1 min-w-[180px]"
              />
              <Button type="button" size="sm" onClick={() => void handleAddHoliday()}>
                Add Closure
              </Button>
            </div>
            {exceptions.length > 0 && (
              <div className="space-y-2">
                {exceptions.map((ex) => (
                  <div
                    key={String(ex.id)}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] dark:border-[#263244] px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{String(ex.exception_date)}</strong> — {String(ex.reason ?? "Closed")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void deleteLiteHolidayExceptionAction(String(ex.id)).then(() =>
                          router.refresh()
                        )
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {section === "orders" && showOrdering && (
        <form
          onSubmit={handleSaveOrderSettings}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pickupEnabled} onChange={(e) => setPickupEnabled(e.target.checked)} />
              Pickup Enabled
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={deliveryEnabled} onChange={(e) => setDeliveryEnabled(e.target.checked)} />
              Delivery Enabled
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={dineInEnabled} onChange={(e) => setDineInEnabled(e.target.checked)} />
              Dine-in Enabled
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Prep Time (mins)</Label>
              <Input type="number" value={prepMinutes} onChange={(e) => setPrepMinutes(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Delivery Fee (INR)</Label>
              <Input type="number" step="0.01" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Packing Charge (INR)</Label>
              <Input type="number" step="0.01" min="0" value={packingCharge} onChange={(e) => setPackingCharge(e.target.value)} placeholder="e.g. 10" />
            </div>
            <div className="space-y-1">
              <Label>Free Delivery Above (INR)</Label>
              <Input type="number" value={freeDeliveryAbove} onChange={(e) => setFreeDeliveryAbove(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Tax (%)</Label>
              <Input type="number" step="0.01" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Pickup Instructions</Label>
              <Input value={pickupInstructions} onChange={(e) => setPickupInstructions(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-[#E5E7EB] dark:border-[#263244] pt-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={payAtShop} onChange={(e) => setPayAtShop(e.target.checked)} />
              Pay at Shop
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={codEnabled} onChange={(e) => setCodEnabled(e.target.checked)} />
              Cash on Delivery
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={onlineEnabled} onChange={(e) => setOnlineEnabled(e.target.checked)} />
              Online Payment {!onlineGatewayConfigured && "(Gateway env not set)"}
            </label>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Order Settings"}
          </Button>
        </form>
      )}

      {section === "notifications" && (
        <form
          onSubmit={handleSaveNotifs}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="space-y-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifNewOrder} onChange={(e) => setNotifNewOrder(e.target.checked)} />
              New order alerts
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifNewBooking} onChange={(e) => setNotifNewBooking(e.target.checked)} />
              New booking alerts
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifCancels} onChange={(e) => setNotifCancels(e.target.checked)} />
              Order &amp; booking cancellation alerts
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifPayments} onChange={(e) => setNotifPayments(e.target.checked)} />
              Payment alerts
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifSound} onChange={(e) => setNotifSound(e.target.checked)} />
              Play sound chime on live requests
            </label>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Notification Preferences"}
          </Button>
        </form>
      )}

      {section === "account" && (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4 text-sm">
          <div>
            <p className="text-xs text-[#64748B]">Owner Name</p>
            <p className="font-semibold">{profile?.full_name ?? "Owner"}</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Account Email</p>
            <p className="font-semibold">{email}</p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/forgot-password">Change / Reset Password</Link>
            </Button>
            <form action={signOutAction}>
              <Button type="submit" size="sm" variant="outline" className="text-rose-600">
                <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out
              </Button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
