"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MenuImageUploader } from "@/components/menu/menu-image-uploader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MENU_ITEM_TAGS,
  TAX_CATEGORIES,
  type MenuCategoryRecord,
  type MenuItemRecord,
  type MenuItemVariantRecord,
  type ModifierGroupRecord,
  type OutletItemOverrideRecord,
} from "@/constants/menu";
import { cn } from "@/lib/utils/cn";
import {
  saveItemModifierGroupsAction,
  saveItemVariantsAction,
  saveOutletOverridesAction,
  updateMenuItemAction,
} from "@/services/menu-actions";
import type { RestaurantOutlet } from "@/types/database";

interface MenuItemEditorProps {
  organisationId: string;
  item: MenuItemRecord;
  categories: MenuCategoryRecord[];
  variants: MenuItemVariantRecord[];
  modifierGroups: ModifierGroupRecord[];
  outlets: RestaurantOutlet[];
  overrides: OutletItemOverrideRecord[];
}

export function MenuItemEditor({
  organisationId,
  item,
  categories,
  variants: initialVariants,
  modifierGroups: initialGroups,
  outlets,
  overrides: initialOverrides,
}: MenuItemEditorProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = React.useState(false);

  // Basic + Pricing + Availability
  const [name, setName] = React.useState(item.name);
  const [categoryId, setCategoryId] = React.useState(item.category_id);
  const [shortDesc, setShortDesc] = React.useState(item.short_description ?? "");
  const [detailedDesc, setDetailedDesc] = React.useState(
    item.detailed_description ?? ""
  );
  const [imageUrl, setImageUrl] = React.useState<string | null>(item.image_url);
  const [tags, setTags] = React.useState<string[]>(item.tags);
  const [basePrice, setBasePrice] = React.useState(Number(item.base_price));
  const [discountedPrice, setDiscountedPrice] = React.useState(
    item.discounted_price !== null ? String(item.discounted_price) : ""
  );
  const [taxCategory, setTaxCategory] = React.useState(item.tax_category);
  const [useVariantPricing, setUseVariantPricing] = React.useState(
    item.use_variant_pricing
  );
  const [isAvailable, setIsAvailable] = React.useState(item.is_available);
  const [availStatus, setAvailStatus] = React.useState(item.availability_status);
  const [prepTime, setPrepTime] = React.useState(
    item.prep_time_minutes !== null ? String(item.prep_time_minutes) : "15"
  );
  const [calories, setCalories] = React.useState(
    item.calories !== null ? String(item.calories) : ""
  );
  const [servingSize, setServingSize] = React.useState(item.serving_size ?? "");
  const [allergenInfo, setAllergenInfo] = React.useState(
    item.allergen_info ?? ""
  );

  // Variants
  const [variants, setVariants] = React.useState(
    initialVariants.map((v) => ({
      name: v.name,
      price: Number(v.price),
      sku: v.sku ?? "",
      is_available: v.is_available,
    }))
  );

  // Modifier Groups
  const [groups, setGroups] = React.useState(
    initialGroups.map((g) => ({
      name: g.name,
      is_required: g.is_required,
      min_selections: g.min_selections,
      max_selections: g.max_selections,
      options: g.options.map((o) => ({
        name: o.name,
        price: Number(o.price),
        is_available: o.is_available,
      })),
    }))
  );

  // Outlet Overrides
  const [outletOverrides, setOutletOverrides] = React.useState(
    outlets.map((o) => {
      const found = initialOverrides.find((ov) => ov.outlet_id === o.id);
      return {
        outlet_id: o.id,
        outlet_name: o.name,
        price_override:
          found?.price_override !== null && found?.price_override !== undefined
            ? String(found.price_override)
            : "",
        is_available: found?.is_available ?? true,
      };
    })
  );

  async function handleSaveCore(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateMenuItemAction(item.id, {
      menuId: item.menu_id,
      category_id: categoryId,
      name,
      short_description: shortDesc || null,
      detailed_description: detailedDesc || null,
      image_url: imageUrl,
      tags,
      base_price: Number(basePrice) || 0,
      discounted_price: discountedPrice ? Number(discountedPrice) : null,
      tax_category: taxCategory,
      use_variant_pricing: useVariantPricing,
      is_available: isAvailable,
      availability_status: availStatus,
      prep_time_minutes: prepTime ? Number(prepTime) : null,
      calories: calories ? Number(calories) : null,
      serving_size: servingSize || null,
      allergen_info: allergenInfo || null,
    });
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Item details saved.");
    router.refresh();
  }

  async function handleSaveVariants() {
    setIsSaving(true);
    const res = await saveItemVariantsAction(item.id, variants);
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Variants saved.");
    router.refresh();
  }

  async function handleSaveModifiers() {
    setIsSaving(true);
    const res = await saveItemModifierGroupsAction(item.id, groups);
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Add-ons & customisations saved.");
    router.refresh();
  }

  async function handleSaveOverrides() {
    setIsSaving(true);
    const res = await saveOutletOverridesAction(
      item.id,
      outletOverrides.map((ov) => ({
        outlet_id: ov.outlet_id,
        price_override: ov.price_override ? Number(ov.price_override) : null,
        is_available: ov.is_available,
      }))
    );
    setIsSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Outlet pricing & availability saved.");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <Link
          href={`/dashboard/menu/${item.menu_id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Menu Editor
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{name}</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Configure item details, dietary tags, variants, add-on groups, and
          outlet-specific pricing.
        </p>
      </div>

      {/* Section 1: Core Item Form */}
      <form
        onSubmit={handleSaveCore}
        className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5"
      >
        <h2 className="text-base font-semibold">
          Basic Information, Classification &amp; Pricing
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Item name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category *</Label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Short description</Label>
          <Input
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Detailed description</Label>
          <textarea
            rows={2}
            value={detailedDesc}
            onChange={(e) => setDetailedDesc(e.target.value)}
            className="w-full rounded-lg border border-input bg-surface p-3 text-sm"
          />
        </div>

        <MenuImageUploader
          organisationId={organisationId}
          folder="items"
          label="Item Image"
          value={imageUrl}
          onChange={setImageUrl}
        />

        {/* Dietary & Descriptive Tags */}
        <div className="space-y-2">
          <Label>Dietary &amp; Descriptive Tags</Label>
          <div className="flex flex-wrap gap-2">
            {MENU_ITEM_TAGS.map((t) => {
              const active = tags.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setTags((prev) =>
                      active
                        ? prev.filter((x) => x !== t.id)
                        : [...prev, t.id]
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors",
                    active
                      ? "border-[#E62E4D] bg-[#E62E4D]/10 text-[#E62E4D]"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pricing */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Base price (â‚¹)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={basePrice}
              onChange={(e) => setBasePrice(Number(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Discounted price (â‚¹)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={discountedPrice}
              onChange={(e) => setDiscountedPrice(e.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Tax category</Label>
            <select
              value={taxCategory}
              onChange={(e) => setTaxCategory(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
            >
              {TAX_CATEGORIES.map((tc) => (
                <option key={tc.value} value={tc.value}>
                  {tc.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Checkbox
            id="useVarPricing"
            checked={useVariantPricing}
            onCheckedChange={(v) => setUseVariantPricing(Boolean(v))}
          />
          <Label htmlFor="useVarPricing" className="text-xs cursor-pointer">
            Use variant pricing (when variants exist, variant price replaces
            base price)
          </Label>
        </div>

        {/* Availability & Prep Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Availability status</Label>
            <select
              value={availStatus}
              onChange={(e) => {
                const v = e.target.value as typeof availStatus;
                setAvailStatus(v);
                setIsAvailable(v === "available");
              }}
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
            >
              <option value="available">Available</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="temporarily_unavailable">
                Temporarily Unavailable
              </option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Prep time (mins)</Label>
            <Input
              type="number"
              min="0"
              value={prepTime}
              onChange={(e) => setPrepTime(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Calories (optional)</Label>
            <Input
              type="number"
              min="0"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Serving size</Label>
            <Input
              value={servingSize}
              onChange={(e) => setServingSize(e.target.value)}
              placeholder="Serves 2"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Allergen information</Label>
          <Input
            value={allergenInfo}
            onChange={(e) => setAllergenInfo(e.target.value)}
            placeholder="Contains dairy, tree nuts"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            loading={isSaving}
            className="bg-[#E62E4D] text-white"
          >
            <Save className="h-4 w-4" />
            Save Core Item Details
          </Button>
        </div>
      </form>

      {/* Section 2: Variants */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Variants (Sizes / Options)</h2>
            <p className="text-xs text-muted-foreground">
              Example: Small â‚¹199, Medium â‚¹299, Large â‚¹399.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setVariants((prev) => [
                ...prev,
                { name: "", price: 0, sku: "", is_available: true },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add Variant
          </Button>
        </div>

        {variants.length > 0 && (
          <div className="space-y-2.5">
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-12 sm:items-center"
              >
                <Input
                  placeholder="Variant name (e.g. Medium)"
                  value={v.name}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, name: e.target.value } : x
                      )
                    )
                  }
                  className="sm:col-span-4"
                />
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Price (â‚¹)"
                  value={v.price}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, price: Number(e.target.value) || 0 }
                          : x
                      )
                    )
                  }
                  className="sm:col-span-3"
                />
                <Input
                  placeholder="SKU (optional)"
                  value={v.sku}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, sku: e.target.value } : x
                      )
                    )
                  }
                  className="sm:col-span-3"
                />
                <div className="flex items-center justify-between sm:col-span-2">
                  <Checkbox
                    checked={v.is_available}
                    onCheckedChange={(val) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, is_available: Boolean(val) } : x
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            loading={isSaving}
            onClick={() => void handleSaveVariants()}
            className="bg-[#E62E4D] text-white"
          >
            <Save className="h-4 w-4" />
            Save Variants
          </Button>
        </div>
      </section>

      {/* Section 3: Add-on Groups */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">
              Add-ons &amp; Customisations
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure optional or required modifier groups with min/max
              selection limits.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setGroups((prev) => [
                ...prev,
                {
                  name: "",
                  is_required: false,
                  min_selections: 0,
                  max_selections: 2,
                  options: [{ name: "", price: 0, is_available: true }],
                },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add Group
          </Button>
        </div>

        <div className="space-y-4">
          {groups.map((g, gIdx) => (
            <div
              key={gIdx}
              className="rounded-xl border border-border bg-muted/20 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
                <Input
                  placeholder="Group name (e.g. Extra Toppings)"
                  value={g.name}
                  onChange={(e) =>
                    setGroups((prev) =>
                      prev.map((x, i) =>
                        i === gIdx ? { ...x, name: e.target.value } : x
                      )
                    )
                  }
                  className="sm:col-span-5"
                />
                <Input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={g.min_selections}
                  onChange={(e) =>
                    setGroups((prev) =>
                      prev.map((x, i) =>
                        i === gIdx
                          ? { ...x, min_selections: Number(e.target.value) || 0 }
                          : x
                      )
                    )
                  }
                  className="sm:col-span-2"
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Max"
                  value={g.max_selections}
                  onChange={(e) =>
                    setGroups((prev) =>
                      prev.map((x, i) =>
                        i === gIdx
                          ? { ...x, max_selections: Number(e.target.value) || 1 }
                          : x
                      )
                    )
                  }
                  className="sm:col-span-2"
                />
                <div className="flex items-center justify-between gap-2 sm:col-span-3">
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <Checkbox
                      checked={g.is_required}
                      onCheckedChange={(v) =>
                        setGroups((prev) =>
                          prev.map((x, i) =>
                            i === gIdx ? { ...x, is_required: Boolean(v) } : x
                          )
                        )
                      }
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setGroups((prev) => prev.filter((_, i) => i !== gIdx))
                    }
                    className="text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 pl-3 border-l-2 border-border">
                {g.options.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center gap-2">
                    <Input
                      placeholder="Option name"
                      value={opt.name}
                      onChange={(e) =>
                        setGroups((prev) =>
                          prev.map((x, i) =>
                            i === gIdx
                              ? {
                                  ...x,
                                  options: x.options.map((o, j) =>
                                    j === oIdx
                                      ? { ...o, name: e.target.value }
                                      : o
                                  ),
                                }
                              : x
                          )
                        )
                      }
                      className="h-9 flex-1"
                    />
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Price (â‚¹)"
                      value={opt.price}
                      onChange={(e) =>
                        setGroups((prev) =>
                          prev.map((x, i) =>
                            i === gIdx
                              ? {
                                  ...x,
                                  options: x.options.map((o, j) =>
                                    j === oIdx
                                      ? {
                                          ...o,
                                          price: Number(e.target.value) || 0,
                                        }
                                      : o
                                  ),
                                }
                              : x
                          )
                        )
                      }
                      className="h-9 w-28"
                    />
                    {g.options.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setGroups((prev) =>
                            prev.map((x, i) =>
                              i === gIdx
                                ? {
                                    ...x,
                                    options: x.options.filter(
                                      (_, j) => j !== oIdx
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                        className="text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setGroups((prev) =>
                      prev.map((x, i) =>
                        i === gIdx
                          ? {
                              ...x,
                              options: [
                                ...x.options,
                                { name: "", price: 0, is_available: true },
                              ],
                            }
                          : x
                      )
                    )
                  }
                  className="text-xs font-medium text-[#E62E4D] hover:underline cursor-pointer"
                >
                  + Add option
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            loading={isSaving}
            onClick={() => void handleSaveModifiers()}
            className="bg-[#E62E4D] text-white"
          >
            <Save className="h-4 w-4" />
            Save Add-on Groups
          </Button>
        </div>
      </section>

      {/* Section 4: Outlet-Specific Pricing & Availability */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Outlet-Specific Pricing &amp; Availability
          </h2>
          <p className="text-xs text-muted-foreground">
            Override the base price (â‚¹{basePrice}) or availability per outlet
            without duplicating this item.
          </p>
        </div>

        {outletOverrides.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No outlets configured in your organisation.
          </p>
        ) : (
          <div className="space-y-2.5">
            {outletOverrides.map((ov, idx) => (
              <div
                key={ov.outlet_id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center"
              >
                <span className="text-sm font-medium">{ov.outlet_name}</span>
                <div className="flex items-center gap-4">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Default (â‚¹${basePrice})`}
                    value={ov.price_override}
                    onChange={(e) =>
                      setOutletOverrides((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? { ...x, price_override: e.target.value }
                            : x
                        )
                      )
                    }
                    className="h-9 w-40"
                  />
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <Checkbox
                      checked={ov.is_available}
                      onCheckedChange={(v) =>
                        setOutletOverrides((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, is_available: Boolean(v) } : x
                          )
                        )
                      }
                    />
                    Available
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            loading={isSaving}
            onClick={() => void handleSaveOverrides()}
            className="bg-[#E62E4D] text-white"
          >
            <Save className="h-4 w-4" />
            Save Outlet Overrides
          </Button>
        </div>
      </section>
    </div>
  );
}
