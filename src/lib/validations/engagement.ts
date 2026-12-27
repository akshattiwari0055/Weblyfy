import { z } from "zod";

export const customerSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Valid email required").optional().or(z.literal("")),
  phone: z.string().trim().max(25).optional(),
  birthday: z.string().optional(),
  preferredLanguage: z.string().trim().max(10).default("en"),
  marketingConsent: z.boolean().default(false),
  preferredOutletId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(400).optional(),
});

export const segmentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(200).optional(),
  minOrders: z.number().int().min(0).optional(),
  minSpend: z.number().min(0).optional(),
  inactiveDays: z.number().int().min(1).optional(),
  marketingConsentOnly: z.boolean().optional(),
});

export const loyaltyProgramSchema = z.object({
  name: z.string().trim().min(2).max(80),
  pointsPer100: z.number().min(0).max(100),
  minEligibleOrderAmount: z.number().min(0),
  pointValueCurrency: z.number().positive(),
  minRedemptionPoints: z.number().int().min(1),
  maxRedemptionPercentage: z.number().min(1).max(100),
});

export const rewardSchema = z.object({
  outletId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(250).optional(),
  pointsCost: z.number().int().positive(),
  rewardType: z.enum([
    "free_item",
    "flat_discount",
    "percentage_discount",
    "custom",
  ]),
  rewardValue: z.number().min(0),
});

export const publicFeedbackSchema = z.object({
  token: z.string().min(8),
  rating: z.number().int().min(1).max(5),
  foodRating: z.number().int().min(1).max(5).optional(),
  serviceRating: z.number().int().min(1).max(5).optional(),
  ambienceRating: z.number().int().min(1).max(5).optional(),
  valueRating: z.number().int().min(1).max(5).optional(),
  writtenReview: z.string().trim().max(1000).optional(),
  privateComment: z.string().trim().max(1000).optional(),
  isAnonymous: z.boolean().default(false),
});

export const campaignSchema = z.object({
  name: z.string().trim().min(2).max(100),
  campaignType: z.string().trim().min(2).max(40),
  channel: z.enum(["email", "whatsapp", "in_app"]),
  segmentId: z.string().uuid().nullable().optional(),
  subject: z.string().trim().max(150).optional(),
  content: z.string().trim().min(5).max(2000),
  scheduledAt: z.string().optional(),
});

export const whatsappConfigSchema = z.object({
  phoneNumberId: z.string().trim().max(60).optional(),
  businessAccountId: z.string().trim().max(60).optional(),
});

export const automationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  triggerType: z.enum([
    "welcome",
    "birthday",
    "win_back",
    "feedback",
    "loyalty_credit",
  ]),
  channel: z.enum(["email", "whatsapp", "in_app"]),
  delayHours: z.number().int().min(0).max(720),
});
