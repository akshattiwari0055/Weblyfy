import { z } from "zod";

export const subscriptionPlanSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  monthlyPrice: z.number().min(0),
  annualPrice: z.number().min(0),
  trialDays: z.number().int().min(0).max(90),
  maxOutlets: z.number().int().min(1).max(10000),
  maxStaff: z.number().int().min(1).max(100000),
  kdsEnabled: z.boolean().default(true),
  loyaltyEnabled: z.boolean().default(false),
  marketingEnabled: z.boolean().default(false),
  multiOutletEnabled: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
});

export const startCheckoutSchema = z.object({
  planId: z.string().uuid(),
  billingInterval: z.enum(["monthly", "annual"]),
  couponCode: z.string().trim().max(40).optional(),
});

export const subscriptionCouponSchema = z.object({
  code: z.string().trim().min(3).max(30),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().positive(),
  usageLimit: z.number().int().positive().nullable().optional(),
});

export const platformBillingSettingsSchema = z.object({
  legalEntityName: z.string().trim().min(2).max(150),
  gstin: z.string().trim().max(25).optional(),
  billingAddress: z.string().trim().max(300).optional(),
  billingState: z.string().trim().max(60).optional(),
  invoicePrefix: z.string().trim().min(2).max(16),
  taxPercentage: z.number().min(0).max(50),
  gracePeriodDays: z.number().int().min(0).max(60),
});
