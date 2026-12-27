import { z } from "zod";

export const businessTypeEnum = z.enum([
  "independent_restaurant",
  "hotel",
  "cafe",
  "cloud_kitchen",
  "restaurant_chain",
  "bar_lounge",
  "other",
]);

export const businessInfoSchema = z.object({
  legal_business_name: z
    .string()
    .trim()
    .min(2, "Legal business name is required"),
  display_name: z.string().trim().min(2, "Display / brand name is required"),
  business_type: businessTypeEnum,
  business_email: z.string().trim().email("Enter a valid business email"),
  business_phone: z.string().trim().min(7, "Enter a valid business phone"),
  website: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || val.startsWith("http://") || val.startsWith("https://"),
      "Website must start with http:// or https://"
    ),
  year_established: z
    .number()
    .int()
    .min(1900, "Enter a valid year")
    .max(2030, "Enter a valid year")
    .nullable()
    .optional(),
  business_description: z.string().trim().max(1000).optional(),
});

export const ownerInfoSchema = z.object({
  owner_full_name: z.string().trim().min(2, "Owner full name is required"),
  owner_email: z.string().trim().email("Enter a valid owner email"),
  owner_phone: z.string().trim().min(7, "Enter a valid owner phone"),
  owner_designation: z.string().trim().min(2, "Designation is required"),
  preferred_contact_method: z.enum(["email", "phone", "whatsapp"]),
});

export const addressInfoSchema = z.object({
  country: z.string().trim().min(2, "Country is required"),
  state: z.string().trim().min(2, "State is required"),
  city: z.string().trim().min(2, "City is required"),
  full_address: z.string().trim().min(5, "Full street address is required"),
  postal_code: z.string().trim().min(3, "Postal code is required"),
});

export const outletItemSchema = z.object({
  outlet_name: z.string().trim().min(2, "Outlet name is required"),
  outlet_type: z.string().trim().min(2, "Outlet type is required"),
  phone: z.string().trim().optional(),
  address: z.string().trim().min(4, "Outlet address is required"),
  city: z.string().trim().min(2, "Outlet city is required"),
  opening_hours: z.string().trim().optional(),
  table_count: z.number().int().min(0).max(500).nullable().optional(),
});

export const fullApplicationSubmitSchema = businessInfoSchema
  .merge(ownerInfoSchema)
  .merge(addressInfoSchema)
  .extend({
    applicationId: z.string().uuid().optional(),
    outlet_count: z.number().int().min(1, "At least 1 outlet is required"),
    outlets: z
      .array(outletItemSchema)
      .min(1, "Add at least one outlet before submitting"),
    terms_accepted: z.literal(true, {
      error: "You must accept the Terms and Conditions",
    }),
    privacy_accepted: z.literal(true, {
      error: "You must accept the Privacy Policy",
    }),
  });

export const draftApplicationSchema = z.object({
  applicationId: z.string().uuid().optional(),
  legal_business_name: z.string().trim().optional().default(""),
  display_name: z.string().trim().optional().default(""),
  business_type: businessTypeEnum.optional().default("independent_restaurant"),
  business_email: z.string().trim().optional().default(""),
  business_phone: z.string().trim().optional().default(""),
  website: z.string().trim().optional().nullable(),
  year_established: z.number().int().nullable().optional(),
  business_description: z.string().trim().optional().nullable(),
  owner_full_name: z.string().trim().optional().default(""),
  owner_email: z.string().trim().optional().default(""),
  owner_phone: z.string().trim().optional().default(""),
  owner_designation: z.string().trim().optional().default("Owner"),
  preferred_contact_method: z
    .enum(["email", "phone", "whatsapp"])
    .optional()
    .default("email"),
  country: z.string().trim().optional().default("India"),
  state: z.string().trim().optional().default(""),
  city: z.string().trim().optional().default(""),
  full_address: z.string().trim().optional().default(""),
  postal_code: z.string().trim().optional().default(""),
  outlet_count: z.number().int().min(1).optional().default(1),
  outlets: z.array(outletItemSchema.partial()).optional().default([]),
  terms_accepted: z.boolean().optional().default(false),
  privacy_accepted: z.boolean().optional().default(false),
});

export type DraftApplicationInput = z.infer<typeof draftApplicationSchema>;
export type FullApplicationSubmitInput = z.infer<
  typeof fullApplicationSubmitSchema
>;

export const adminOnboardingReviewSchema = z.object({
  applicationId: z.string().uuid("Invalid application ID"),
  action: z.enum([
    "under_review",
    "more_info_required",
    "approved",
    "rejected",
  ]),
  note: z.string().trim().max(1500).optional(),
});

export type AdminOnboardingReviewInput = z.infer<
  typeof adminOnboardingReviewSchema
>;
