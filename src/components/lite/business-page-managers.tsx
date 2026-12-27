"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Palette,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Sparkles,
  Store,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  APPROVED_ACCENT_COLORS,
  type BusinessDisplayStyle,
  type QrPosterTemplate,
} from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import { dispatchGuideAction } from "@/constants/guide-registry";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import {
  ensureOrRegenerateBusinessQrAction,
  saveBusinessAppearanceAction,
  saveLiteCategoryAction,
  saveLiteItemAction,
  toggleLiteItemAvailabilityAction,
  updateBusinessSlugAction,
} from "@/services/business-page-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BusinessPageHubClient({
  initialSlug,
  businessName,
  isPublished,
}: {
  initialSlug: string;
  businessName: string;
  isPublished: boolean;
}) {
  const router = useRouter();
  const [slug, setSlug] = React.useState(initialSlug);
  const [saving, setSaving] = React.useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://weblyfy.vercel.app";
  const publicUrl = `${origin}/b/${initialSlug}`;

  async function handleSaveSlug(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateBusinessSlugAction(slug);
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Public business URL updated!");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">{businessName}</h2>
            <p className="text-xs text-[#64748B]">Shareable Digital Business Card</p>
          </div>
          <Badge
            className={
              isPublished
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }
          >
            {isPublished ? "Published & Live" : "Unpublished"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
          <code className="flex-1 truncate text-xs font-semibold text-[#111827]">
            {publicUrl}
          </code>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(publicUrl);
              toast.success("Public URL copied!");
            }}
          >
            <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
          </Button>
          <Button asChild size="sm">
            <Link href={`/b/${initialSlug}`} target="_blank">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open Page
            </Link>
          </Button>
        </div>

        <form onSubmit={handleSaveSlug} className="flex flex-wrap items-end gap-3 pt-2">
          <div className="flex-1 min-w-[220px] space-y-1.5">
            <Label className="text-xs">Custom URL Slug</Label>
            <div className="flex items-center">
              <span className="rounded-l-lg border border-r-0 border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B]">
                /b/
              </span>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="rounded-l-none text-sm"
                required
              />
            </div>
          </div>
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? "Updating..." : "Update URL"}
          </Button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/dashboard/business-page/appearance"
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 hover:border-[#E62E4D] transition space-y-2"
        >
          <Palette className="h-5 w-5 text-[#E62E4D]" />
          <h3 className="text-sm font-bold text-[#111827]">Appearance &amp; Status</h3>
          <p className="text-xs text-[#64748B]">
            Logo, cover photo, theme colour, WhatsApp &amp; availability toggles.
          </p>
        </Link>

        <Link
          href="/dashboard/business-page/catalogue"
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 hover:border-[#E62E4D] transition space-y-2"
        >
          <Store className="h-5 w-5 text-[#E62E4D]" />
          <h3 className="text-sm font-bold text-[#111827]">Products &amp; Services</h3>
          <p className="text-xs text-[#64748B]">
            Add categories, items, prices, photos, and featured highlights.
          </p>
        </Link>

        <Link
          href="/dashboard/business-page/qr"
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 hover:border-[#E62E4D] transition space-y-2"
        >
          <QrCode className="h-5 w-5 text-[#E62E4D]" />
          <h3 className="text-sm font-bold text-[#111827]">QR Code &amp; Posters</h3>
          <p className="text-xs text-[#64748B]">
            Download PNG/SVG QR codes and print-ready A4 shop posters.
          </p>
        </Link>
      </div>
    </div>
  );
}

export function BusinessAppearanceClient({
  organisation,
  settings,
  branding,
}: {
  organisation: { id?: string; name: string; slug: string; description: string | null; logo_url: string | null };
  settings: {
    is_published: boolean;
    temporarily_unavailable: boolean;
    accepting_orders: boolean;
    accepting_bookings: boolean;
    whatsapp_enabled: boolean;
    whatsapp_number: string | null;
    display_style: BusinessDisplayStyle;
    accent_color: string;
    cover_image_url: string | null;
    hide_out_of_stock: boolean;
  } | null;
  branding: { instagram_url: string | null; facebook_url: string | null } | null;
}) {
  const router = useRouter();
  const [description, setDescription] = React.useState(organisation.description ?? "");
  const [logoUrl, setLogoUrl] = React.useState(organisation.logo_url ?? "");
  const [coverImageUrl, setCoverImageUrl] = React.useState(settings?.cover_image_url ?? "");
  const [accentColor, setAccentColor] = React.useState<string>(settings?.accent_color ?? "#E62E4D");
  const [displayStyle, setDisplayStyle] = React.useState<BusinessDisplayStyle>(
    settings?.display_style ?? "modern"
  );
  const [isPublished, setIsPublished] = React.useState(settings?.is_published ?? true);
  const [temporarilyUnavailable, setTemporarilyUnavailable] = React.useState(
    settings?.temporarily_unavailable ?? false
  );
  const [acceptingOrders, setAcceptingOrders] = React.useState(settings?.accepting_orders ?? true);
  const [acceptingBookings, setAcceptingBookings] = React.useState(
    settings?.accepting_bookings ?? true
  );
  const [whatsappEnabled, setWhatsappEnabled] = React.useState(
    settings?.whatsapp_enabled ?? false
  );
  const [whatsappNumber, setWhatsappNumber] = React.useState(settings?.whatsapp_number ?? "");
  const [hideOutOfStock, setHideOutOfStock] = React.useState(
    settings?.hide_out_of_stock ?? false
  );
  const [instagramUrl, setInstagramUrl] = React.useState(branding?.instagram_url ?? "");
  const [facebookUrl, setFacebookUrl] = React.useState(branding?.facebook_url ?? "");
  const [saving, setSaving] = React.useState(false);

  async function uploadAsset(file: File, folder: string, onDone: (url: string) => void) {
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) {
      toast.error("Image must be PNG/JPG/WebP under 3 MB.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const ext = file.name.split(".").pop() || "png";
    const prefix = organisation.id ? `${organisation.id}/` : "";
    const path = `${prefix}${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("brand-assets").upload(path, file, { upsert: true });
    if (error) {
      toast.error(`Upload failed: ${error.message}`);
      return;
    }
    const { data } = supabase.storage.from("brand-assets").getPublicUrl(path);
    if (data?.publicUrl) {
      onDone(data.publicUrl);
      toast.success("Image uploaded!");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveBusinessAppearanceAction({
      description,
      logoUrl,
      coverImageUrl,
      accentColor,
      displayStyle,
      isPublished,
      temporarilyUnavailable,
      acceptingOrders,
      acceptingBookings,
      whatsappEnabled,
      whatsappNumber,
      hideOutOfStock,
      instagramUrl,
      facebookUrl,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Appearance settings saved!");
    dispatchGuideAction("publication_completed");
    router.refresh();
  }

  return (
    <div data-tour="business-profile" className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 lg:col-span-7"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Logo</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs font-medium">
              <Upload className="h-3.5 w-3.5" />
              <span>{logoUrl ? "Replace Logo" : "Upload Logo"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadAsset(f, "lite-logos", setLogoUrl);
                }}
              />
            </label>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Cover Image</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs font-medium">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{coverImageUrl ? "Replace Cover" : "Upload Cover"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadAsset(f, "lite-covers", setCoverImageUrl);
                }}
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Business Description</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Accent Colour</Label>
          <div className="flex flex-wrap gap-2">
            {APPROVED_ACCENT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setAccentColor(c.value)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium",
                  accentColor === c.value ? "border-[#111827] ring-1 ring-[#111827]" : "border-[#E5E7EB]"
                )}
              >
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: c.value }} />
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Display Style</Label>
          <select
            value={displayStyle}
            onChange={(e) => setDisplayStyle(e.target.value as BusinessDisplayStyle)}
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
          >
            <option value="modern">Modern SaaS</option>
            <option value="minimal">Clean Minimal</option>
            <option value="warm">Warm Neighbourhood</option>
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs text-[#111827]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            Publish Public Business Page
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={temporarilyUnavailable} onChange={(e) => setTemporarilyUnavailable(e.target.checked)} />
            Temporarily Unavailable
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={acceptingOrders} onChange={(e) => setAcceptingOrders(e.target.checked)} />
            Accepting Orders
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={acceptingBookings} onChange={(e) => setAcceptingBookings(e.target.checked)} />
            Accepting Bookings
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hideOutOfStock} onChange={(e) => setHideOutOfStock(e.target.checked)} />
            Hide Sold-Out Items
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={whatsappEnabled} onChange={(e) => setWhatsappEnabled(e.target.checked)} />
            Show WhatsApp Button
          </label>
        </div>

        {whatsappEnabled && (
          <div className="space-y-1.5">
            <Label className="text-xs">WhatsApp Number (with country code)</Label>
            <Input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+91 9876543210"
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Instagram URL</Label>
            <Input value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} placeholder="https://instagram.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Facebook URL</Label>
            <Input value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} placeholder="https://facebook.com/..." />
          </div>
        </div>

        <Button type="submit" disabled={saving}>
          <Check className="mr-1.5 h-4 w-4" />
          {saving ? "Saving..." : "Save Appearance"}
        </Button>
      </form>

      {/* Live Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-20 rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden shadow-xs">
          <div className="border-b border-[#E5E7EB] px-4 py-2.5 text-xs font-semibold text-[#64748B]">
            Live Mobile Card Preview
          </div>
          <div
            className="h-28 w-full"
            style={{
              background: coverImageUrl
                ? `url(${coverImageUrl}) center/cover`
                : `linear-gradient(135deg, ${accentColor} 0%, #111827 100%)`,
            }}
          />
          <div className="p-5 -mt-8 space-y-3">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Logo" className="h-14 w-14 rounded-xl border bg-white object-cover" />
              ) : (
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  <Store className="h-6 w-6" />
                </div>
              )}
              <div className="pt-4">
                <p className="font-bold text-[#111827]">{organisation.name}</p>
                <p className="text-xs text-[#64748B]">/b/{organisation.slug}</p>
              </div>
            </div>
            <p className="text-xs text-[#475569]">{description || "Your business description appears here."}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BusinessCatalogueClient({
  categories,
  items: initialItems,
  featuredIds,
}: {
  categories: Array<{ id: string; name: string }>;
  items: Array<{
    id: string;
    category_id: string;
    name: string;
    short_description: string | null;
    base_price: number;
    image_url: string | null;
    is_available: boolean;
  }>;
  featuredIds: string[];
}) {
  const router = useRouter();
  const [items, applyItemPatch] = React.useOptimistic(
    initialItems,
    (state, patch: { id: string; is_available: boolean }) =>
      state.map((i) =>
        i.id === patch.id ? { ...i, is_available: patch.is_available } : i
      )
  );
  const [catName, setCatName] = React.useState("");
  const [addingCat, setAddingCat] = React.useState(false);

  const [categoryId, setCategoryId] = React.useState(categories[0]?.id ?? "");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [price, setPrice] = React.useState("199");
  const [imageUrl, setImageUrl] = React.useState("");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [savingItem, setSavingItem] = React.useState(false);

  async function handleAddCat(e: React.FormEvent) {
    e.preventDefault();
    setAddingCat(true);
    const res = await saveLiteCategoryAction(catName);
    setAddingCat(false);
    if (res.error) return toast.error(res.error);
    toast.success("Category created!");
    setCatName("");
    router.refresh();
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    setSavingItem(true);
    const res = await saveLiteItemAction({
      categoryId: categoryId || categories[0]?.id,
      name,
      description,
      price: Number(price),
      imageUrl,
      isAvailable: true,
      isFeatured,
    });
    setSavingItem(false);
    if (res.error) return toast.error(res.error);
    toast.success("Product / service added!");
    dispatchGuideAction("database_record_created");
    setName("");
    setDescription("");
    setImageUrl("");
    setIsFeatured(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAddCat} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px] space-y-1.5">
          <Label className="text-xs">New Category (e.g. Cakes, Haircuts, Groceries)</Label>
          <Input value={catName} onChange={(e) => setCatName(e.target.value)} required />
        </div>
        <Button type="submit" variant="outline" disabled={addingCat}>
          <Plus className="mr-1.5 h-4 w-4" />
          {addingCat ? "Adding..." : "Add Category"}
        </Button>
      </form>

      <form
        data-tour="add-product"
        onSubmit={handleAddItem}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-[#111827]">Add Product or Service</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Category</Label>
            <select
              value={categoryId || categories[0]?.id || ""}
              onChange={(e) => setCategoryId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              required
            >
              {categories.length === 0 && <option value="">Add a category first</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Chocolate Cake / Haircut" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Price (INR)</Label>
            <Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Short Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-xs font-medium text-[#111827]">
            <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
            <Sparkles className="h-3.5 w-3.5 text-[#E62E4D]" /> Feature at top of business card
          </label>
          <Button type="submit" disabled={savingItem || categories.length === 0}>
            <Plus className="mr-1.5 h-4 w-4" />
            {savingItem ? "Saving..." : "Add Item"}
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No products or services yet.</div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#111827]">{item.name}</span>
                  {featuredIds.includes(item.id) && (
                    <Badge className="bg-[#FFF1F3] text-[#E62E4D] text-[10px]">Featured</Badge>
                  )}
                </div>
                <p className="text-xs text-[#64748B]">{formatMoney(Number(item.base_price))}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const nextAvail = !item.is_available;
                  React.startTransition(async () => {
                    applyItemPatch({ id: item.id, is_available: nextAvail });
                    const res = await toggleLiteItemAvailabilityAction(item.id, nextAvail);
                    if (res.error) {
                      toast.error(res.error);
                      router.refresh();
                      return;
                    }
                    toast.success(nextAvail ? "Marked Available" : "Marked Sold Out");
                    router.refresh();
                  });
                }}
              >
                {item.is_available ? "Available" : "Sold Out"}
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function BusinessQrPosterClient({
  businessName,
  slug,
  phone,
  address,
  logoUrl,
  initialTemplate = "branded",
}: {
  businessName: string;
  slug: string;
  phone: string | null;
  address: string | null;
  logoUrl: string | null;
  initialTemplate?: QrPosterTemplate;
}) {
  const router = useRouter();
  const [template, setTemplate] = React.useState<QrPosterTemplate>(initialTemplate);
  const [pngUrl, setPngUrl] = React.useState<string>("");
  const [svgMarkup, setSvgMarkup] = React.useState<string>("");
  const [regenerating, setRegenerating] = React.useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://weblyfy.vercel.app";
  const publicUrl = `${origin}/b/${slug}`;

  React.useEffect(() => {
    void QRCode.toDataURL(publicUrl, { width: 512, margin: 2 }).then(setPngUrl);
    void QRCode.toString(publicUrl, { type: "svg", margin: 2 }).then(setSvgMarkup);
  }, [publicUrl]);

  function downloadSvg() {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRegenerate() {
    setRegenerating(true);
    const res = await ensureOrRegenerateBusinessQrAction(template, true);
    setRegenerating(false);
    if (res.error) return toast.error(res.error);
    toast.success("QR token regenerated & old token revoked.");
    router.refresh();
  }

  return (
    <div data-tour="business-qr" className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5 print:hidden">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#111827]">Poster Template</h2>
          <div className="grid grid-cols-3 gap-2">
            {(["minimal", "marketing", "branded"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTemplate(t)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs font-semibold capitalize",
                  template === t
                    ? "border-[#E62E4D] bg-[#FFF1F3] text-[#E62E4D]"
                    : "border-[#E5E7EB] text-[#64748B]"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {pngUrl && (
              <Button asChild size="sm" variant="outline">
                <a href={pngUrl} download={`${slug}-qr.png`}>
                  <Download className="mr-1.5 h-3.5 w-3.5" /> PNG
                </a>
              </Button>
            )}
            {svgMarkup && (
              <Button size="sm" variant="outline" onClick={downloadSvg}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> SVG
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(publicUrl);
                toast.success("Public URL copied!");
              }}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy URL
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" /> Print A4 Poster
            </Button>
          </div>

          <Button
            size="sm"
            variant="ghost"
            disabled={regenerating}
            onClick={() => void handleRegenerate()}
            className="text-xs text-[#64748B]"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            {regenerating ? "Regenerating..." : "Regenerate QR Token"}
          </Button>
        </div>
      </div>

      {/* A4 Printable Poster Preview */}
      <div className="lg:col-span-7">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-5 shadow-xs print:border-none print:shadow-none">
          {template === "branded" && logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={businessName} className="mx-auto h-16 w-16 rounded-2xl object-cover border" />
          )}

          <div>
            {template === "marketing" && (
              <p className="text-xs font-bold uppercase tracking-widest text-[#E62E4D]">
                SCAN TO ORDER OR BOOK
              </p>
            )}
            <h3 className="mt-1 text-2xl font-extrabold uppercase tracking-tight text-[#111827]">
              WELCOME TO {businessName}
            </h3>
            {template !== "minimal" && (
              <p className="mt-1 text-sm text-[#64748B]">Scan. Explore. Order.</p>
            )}
          </div>

          {pngUrl && (
            <div className="mx-auto inline-block rounded-2xl border border-[#E5E7EB] bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pngUrl} alt="Business QR Code" className="h-56 w-56" />
            </div>
          )}

          {template === "branded" && (address || phone) && (
            <p className="text-xs text-[#64748B]">
              {[address, phone].filter(Boolean).join(" • ")}
            </p>
          )}

          <p className="text-xs font-semibold text-[#94A3B8]">
            Powered by <span className="text-[#111827]">WEBLYFY</span>
          </p>
        </div>
      </div>
    </div>
  );
}
