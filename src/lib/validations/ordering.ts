import { z } from "zod";

export const orderItemInputSchema = z.object({
  menu_item_id: z.string().uuid("Invalid menu item"),
  variant_id: z.string().uuid("Invalid variant").nullable().optional(),
  modifier_option_ids: z.array(z.string().uuid()).default([]),
  quantity: z.number().int().min(1).max(99),
  special_instructions: z.string().max(300).optional(),
});

export const placeOrderInputSchema = z.object({
  qrToken: z.string().min(12, "Invalid QR token"),
  idempotencyKey: z.string().min(8, "Missing idempotency key").max(100),
  customerName: z.string().trim().max(100).optional(),
  customerPhone: z
    .string()
    .trim()
    .max(20)
    .refine(
      (val) => val.length === 0 || /^[+\d\s()-]{6,20}$/.test(val),
      "Enter a valid phone number"
    )
    .optional(),
  specialInstructions: z.string().trim().max(500).optional(),
  items: z.array(orderItemInputSchema).min(1, "Your cart is empty").max(50),
});

export const serviceRequestInputSchema = z.object({
  qrToken: z.string().min(12, "Invalid QR token"),
  requestType: z.enum([
    "call_waiter",
    "request_water",
    "request_bill",
    "assistance",
  ]),
  notes: z.string().trim().max(250).optional(),
});

export type PlaceOrderInput = z.infer<typeof placeOrderInputSchema>;
export type ServiceRequestInput = z.infer<typeof serviceRequestInputSchema>;
