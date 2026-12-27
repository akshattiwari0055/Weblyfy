import { z } from "zod";

export const liteBusinessTypeEnum = z.enum([
  "cafe",
  "bakery",
  "grocery",
  "juice_shop",
  "food_stall",
  "home_kitchen",
  "salon",
  "repair_shop",
  "clothing_store",
  "local_services",
  "other",
]);

export const interactionModeEnum = z.enum([
  "ordering",
  "booking",
  "both",
  "enquiry",
]);

export const liteBusinessHourSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  openTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
});

export const liteRegistrationSchema = z.object({
  businessType: liteBusinessTypeEnum,
  interactionMode: interactionModeEnum,
  businessName: z.string().trim().min(2, "Business name is required").max(100),
  ownerName: z.string().trim().min(2, "Owner name is required").max(100),
  phone: z.string().trim().min(6, "Valid phone number is required").max(20),
  email: z.string().trim().email("Valid email address is required"),
  description: z.string().trim().max(400).optional().or(z.literal("")),
  address: z.string().trim().min(3, "Business address is required").max(250),
  city: z.string().trim().min(2, "City is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  logoUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  hours: z.array(liteBusinessHourSchema).length(7),
});

export type LiteRegistrationInput = z.infer<typeof liteRegistrationSchema>;
