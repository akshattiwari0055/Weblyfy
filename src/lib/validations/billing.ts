import { z } from "zod";

export const posOrderSchema = z.object({
  outletId: z.string().uuid(),
  orderType: z.enum(["dine_in", "takeaway", "delivery"]),
  tableId: z.string().uuid().nullable().optional(),
  customerName: z.string().trim().max(100).optional(),
  customerPhone: z.string().trim().max(25).optional(),
  specialInstructions: z.string().trim().max(400).optional(),
  idempotencyKey: z.string().min(8).max(100),
  items: z
    .array(
      z.object({
        menu_item_id: z.string().uuid(),
        variant_id: z.string().uuid().nullable().optional(),
        modifier_option_ids: z.array(z.string().uuid()).default([]),
        quantity: z.number().int().min(1).max(99),
        special_instructions: z.string().max(250).optional(),
      })
    )
    .min(1, "Add at least one item"),
});

export const issueInvoiceSchema = z.object({
  orderId: z.string().uuid(),
  discountRuleId: z.string().uuid().nullable().optional(),
  couponCode: z.string().trim().max(40).optional(),
});

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  paymentMethod: z.enum([
    "cash",
    "upi",
    "card",
    "bank_transfer",
    "gateway",
    "other",
  ]),
  amount: z.number().positive("Amount must be greater than 0"),
  idempotencyKey: z.string().min(6).max(100),
  splitLabel: z.string().trim().max(60).optional(),
});

export const discountRuleSchema = z.object({
  outletId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(80),
  couponCode: z.string().trim().max(30).optional(),
  discountType: z.enum(["percentage", "fixed"]),
  scope: z.enum(["order", "item", "category"]).default("order"),
  discountValue: z.number().positive(),
  minimumOrderAmount: z.number().min(0).default(0),
  maximumDiscount: z.number().min(0).nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
});

export const refundRequestSchema = z.object({
  paymentId: z.string().uuid(),
  invoiceId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().trim().min(3).max(250),
});

export const cashRegisterOpenSchema = z.object({
  outletId: z.string().uuid(),
  openingBalance: z.number().min(0),
});

export const cashMovementSchema = z.object({
  registerSessionId: z.string().uuid(),
  movementType: z.enum(["cash_in", "cash_out"]),
  amount: z.number().positive(),
  reason: z.string().trim().min(2).max(200),
});

export const cashRegisterCloseSchema = z.object({
  registerSessionId: z.string().uuid(),
  closingBalance: z.number().min(0),
});

export const billingSettingsSchema = z.object({
  outletId: z.string().uuid(),
  taxLabel: z.string().trim().min(1).max(20),
  taxPercentage: z.number().min(0).max(50),
  taxInclusive: z.boolean(),
  gstMode: z.enum(["cgst_sgst", "igst", "exempt"]),
  gstin: z.string().trim().max(20).optional(),
  legalBillingName: z.string().trim().max(120).optional(),
  billingState: z.string().trim().max(60).optional(),
  billingAddress: z.string().trim().max(300).optional(),
  invoicePrefix: z.string().trim().min(1).max(12),
  serviceChargeEnabled: z.boolean(),
  serviceChargePercentage: z.number().min(0).max(30),
});
