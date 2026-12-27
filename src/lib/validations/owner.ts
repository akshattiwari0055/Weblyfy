import { z } from "zod";

export const OWNER_OUTLET_TYPES = [
  "Fine Dining",
  "Casual Dining",
  "Cafe",
  "Rooftop",
  "Bar/Lounge",
  "Cloud Kitchen",
  "Banquet",
  "Food Court",
  "Other",
] as const;

export const businessProfileSchema = z.object({
  legal_name: z.string().trim().max(120).optional().nullable(),
  name: z.string().trim().min(2, "Display name must be at least 2 characters").max(100),
  description: z.string().trim().max(1000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  email: z
    .string()
    .trim()
    .email("Enter a valid business email")
    .optional()
    .or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable(),
  website: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (v) => !v || v.startsWith("http://") || v.startsWith("https://"),
      "Website must start with http:// or https://"
    ),
  year_established: z.number().int().min(1900).max(2030).nullable().optional(),
  country: z.string().trim().max(60).optional().nullable(),
  state: z.string().trim().max(60).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
  full_address: z.string().trim().max(250).optional().nullable(),
  postal_code: z.string().trim().max(20).optional().nullable(),
  gst_number: z.string().trim().max(30).optional().nullable(),
  fssai_number: z.string().trim().max(30).optional().nullable(),
  registration_number: z.string().trim().max(50).optional().nullable(),
  logo_url: z.string().trim().optional().nullable(),
  cover_image_url: z.string().trim().optional().nullable(),
  primary_color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Use hex color e.g. #2563EB"),
  secondary_color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Use hex color e.g. #111827"),
  instagram_url: z.string().trim().optional().nullable(),
  facebook_url: z.string().trim().optional().nullable(),
  twitter_url: z.string().trim().optional().nullable(),
});

export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;

export const createOutletSchema = z.object({
  name: z.string().trim().min(2, "Outlet name is required").max(100),
  outlet_type: z.enum(OWNER_OUTLET_TYPES),
  description: z.string().trim().max(600).optional().nullable(),
  phone: z.string().trim().min(7, "Phone number is required").max(30),
  email: z
    .string()
    .trim()
    .email("Enter a valid outlet email")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().min(4, "Full address is required").max(250),
  city: z.string().trim().min(2, "City is required").max(60),
  state: z.string().trim().min(2, "State is required").max(60),
  postal_code: z.string().trim().min(3, "Postal code is required").max(20),
  opening_hours_summary: z.string().trim().max(120).optional().nullable(),
  table_count: z.number().int().min(0).max(500).default(0),
  cover_image_url: z.string().trim().optional().nullable(),
});

export type CreateOutletInput = z.infer<typeof createOutletSchema>;

export const updateOutletGeneralSchema = z.object({
  name: z.string().trim().min(2, "Outlet name is required").max(100),
  outlet_type: z.string().trim().min(2).max(60),
  description: z.string().trim().max(600).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
  state: z.string().trim().max(60).optional().nullable(),
  postal_code: z.string().trim().max(20).optional().nullable(),
  table_count: z.number().int().min(0).max(500).default(0),
});

export type UpdateOutletGeneralInput = z.infer<typeof updateOutletGeneralSchema>;

export const outletHoursDaySchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  is_open: z.boolean(),
  slots: z
    .array(
      z.object({
        open: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
        close: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
      })
    )
    .min(1, "Add at least one time slot"),
});

export const outletHoursPayloadSchema = z.object({
  days: z.array(outletHoursDaySchema).length(7),
  special_closed_dates: z.array(z.string()).default([]),
});

export type OutletHoursPayload = z.infer<typeof outletHoursPayloadSchema>;

export const outletPreferencesSchema = z.object({
  default_currency: z.enum(["INR", "USD", "EUR", "GBP", "AED"]),
  timezone: z.string().trim().min(2).max(60),
  language: z.enum(["en", "hi", "ta", "te", "kn", "mr"]),
  tax_label: z.string().trim().min(1).max(20),
  tax_percentage: z.number().min(0).max(50),
  service_charge_enabled: z.boolean(),
  service_charge_percentage: z.number().min(0).max(30),
});

export type OutletPreferencesInput = z.infer<typeof outletPreferencesSchema>;

export const outletBrandingSchema = z.object({
  logo_url: z.string().trim().optional().nullable(),
  cover_image_url: z.string().trim().optional().nullable(),
  accent_color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Use hex color"),
});

export type OutletBrandingInput = z.infer<typeof outletBrandingSchema>;

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid user email"),
  role: z.enum([
    "restaurant_manager",
    "kitchen_staff",
    "waiter",
    "cashier",
    "restaurant_owner",
    "hotel_owner",
  ]),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
