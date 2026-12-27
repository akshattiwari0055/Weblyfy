import { z } from "zod";

export const menuSchema = z.object({
  name: z.string().trim().min(2, "Menu name is required").max(100),
  description: z.string().trim().max(500).optional().nullable(),
  menu_type: z.enum([
    "all_day",
    "breakfast",
    "lunch",
    "dinner",
    "beverages",
    "special",
    "custom",
  ]),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  outletIds: z.array(z.string().uuid()).default([]),
  schedule_start: z.string().regex(/^\d{2}:\d{2}$/).default("00:00"),
  schedule_end: z.string().regex(/^\d{2}:\d{2}$/).default("23:59"),
});

export type MenuInput = z.infer<typeof menuSchema>;

export const categorySchema = z.object({
  menuId: z.string().uuid(),
  name: z.string().trim().min(1, "Category name is required").max(80),
  description: z.string().trim().max(400).optional().nullable(),
  image_url: z.string().trim().optional().nullable(),
  is_active: z.boolean().default(true),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export const menuItemSchema = z.object({
  menuId: z.string().uuid(),
  category_id: z.string().uuid("Select a category"),
  name: z.string().trim().min(1, "Item name is required").max(120),
  short_description: z.string().trim().max(240).optional().nullable(),
  detailed_description: z.string().trim().max(1500).optional().nullable(),
  image_url: z.string().trim().optional().nullable(),
  tags: z.array(z.string()).default([]),
  base_price: z.number().min(0, "Price cannot be negative"),
  discounted_price: z.number().min(0).nullable().optional(),
  tax_category: z.string().trim().default("standard_gst"),
  use_variant_pricing: z.boolean().default(false),
  is_available: z.boolean().default(true),
  availability_status: z
    .enum(["available", "out_of_stock", "temporarily_unavailable"])
    .default("available"),
  prep_time_minutes: z.number().int().min(0).max(300).nullable().optional(),
  calories: z.number().int().min(0).max(10000).nullable().optional(),
  serving_size: z.string().trim().max(60).optional().nullable(),
  allergen_info: z.string().trim().max(300).optional().nullable(),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;

export const variantListSchema = z.array(
  z.object({
    name: z.string().trim().min(1, "Variant name is required").max(60),
    price: z.number().min(0, "Variant price must be >= 0"),
    sku: z.string().trim().max(40).optional().nullable(),
    is_available: z.boolean().default(true),
  })
);

export const modifierGroupsListSchema = z.array(
  z
    .object({
      name: z.string().trim().min(1, "Group name is required").max(80),
      is_required: z.boolean().default(false),
      min_selections: z.number().int().min(0),
      max_selections: z.number().int().min(1),
      options: z
        .array(
          z.object({
            name: z.string().trim().min(1, "Option name is required").max(80),
            price: z.number().min(0),
            is_available: z.boolean().default(true),
          })
        )
        .min(1, "Each add-on group must have at least one option"),
    })
    .refine((g) => g.max_selections >= g.min_selections, {
      message: "Max selections must be >= min selections",
    })
);

export const outletOverridesListSchema = z.array(
  z.object({
    outlet_id: z.string().uuid(),
    price_override: z.number().min(0).nullable(),
    is_available: z.boolean(),
  })
);
