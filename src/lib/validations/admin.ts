import { z } from "zod";

export const reviewApplicationSchema = z.object({
  applicationId: z.string().uuid("Invalid application ID"),
  decision: z.enum(["under_review", "approved", "rejected"]),
  internalNotes: z.string().max(1000).optional(),
});

export type ReviewApplicationInput = z.infer<typeof reviewApplicationSchema>;

export const toggleOrganisationStatusSchema = z.object({
  organisationId: z.string().uuid("Invalid organisation ID"),
  status: z.enum(["approved", "suspended"]),
});

export type ToggleOrganisationStatusInput = z.infer<
  typeof toggleOrganisationStatusSchema
>;

export const toggleUserStatusSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
  accountStatus: z.enum(["active", "suspended"]),
});

export type ToggleUserStatusInput = z.infer<typeof toggleUserStatusSchema>;

export const platformSettingsSchema = z.object({
  platform_name: z
    .string()
    .trim()
    .min(2, "Platform name must be at least 2 characters")
    .max(60),
  tagline: z.string().trim().min(2).max(160),
  support_email: z.string().trim().email("Enter a valid support email"),
  default_currency: z.enum(["INR", "USD", "EUR", "GBP", "AED"]),
  default_timezone: z.string().trim().min(2).max(60),
  allow_public_registration: z.boolean(),
  require_application_approval: z.boolean(),
  maintenance_mode: z.boolean(),
});

export type PlatformSettingsInput = z.infer<typeof platformSettingsSchema>;
