import { z } from "zod";

export const businessSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "URL slug must be at least 3 characters")
  .max(60, "URL slug must be at most 60 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");

export const businessAppearanceSchema = z.object({
  description: z.string().trim().max(400).optional().or(z.literal("")),
  logoUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  coverImageUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  accentColor: z.enum(["#E62E4D", "#2563EB", "#059669", "#D97706", "#111827"]),
  displayStyle: z.enum(["modern", "minimal", "warm"]),
  isPublished: z.boolean(),
  temporarilyUnavailable: z.boolean(),
  acceptingOrders: z.boolean(),
  acceptingBookings: z.boolean(),
  whatsappEnabled: z.boolean(),
  whatsappNumber: z.string().trim().max(25).optional().or(z.literal("")),
  hideOutOfStock: z.boolean(),
  instagramUrl: z.string().trim().max(300).optional().or(z.literal("")),
  facebookUrl: z.string().trim().max(300).optional().or(z.literal("")),
});

export const liteCatalogueCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(80),
});

export const liteCatalogueItemSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2, "Item name is required").max(120),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  price: z.number().min(0, "Price cannot be negative"),
  imageUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});
