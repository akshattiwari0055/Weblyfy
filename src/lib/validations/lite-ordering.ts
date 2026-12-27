import { z } from "zod";

export const liteCartItemPayloadSchema = z.object({
  itemId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  modifierOptionIds: z.array(z.string().uuid()).default([]),
  quantity: z.number().int().min(1).max(50),
  instructions: z.string().trim().max(300).optional(),
});

export const liteStorefrontCheckoutSchema = z
  .object({
    businessSlug: z.string().trim().min(2),
    idempotencyKey: z.string().trim().min(8).max(120),
    fulfilmentType: z.enum(["pickup", "delivery", "dine_in"]),
    paymentMethod: z.enum(["pay_at_shop", "cod", "online"]),
    customerName: z
      .string()
      .trim()
      .max(120)
      .optional()
      .or(z.literal("")),
    customerPhone: z
      .string()
      .trim()
      .max(20)
      .optional()
      .or(z.literal("")),
    customerEmail: z
      .string()
      .trim()
      .email("Invalid email address")
      .optional()
      .or(z.literal("")),
    specialInstructions: z.string().trim().max(500).optional(),
    wantsPacking: z.boolean().optional().default(false),
    deliveryAddress: z
      .object({
        address: z.string().trim().max(300).optional(),
        landmark: z.string().trim().max(150).optional(),
        city: z.string().trim().max(100).optional(),
        postalCode: z.string().trim().max(20).optional(),
        instructions: z.string().trim().max(300).optional(),
      })
      .optional(),
    items: z.array(liteCartItemPayloadSchema).min(1, "Your cart is empty"),
  })
  .superRefine((data, ctx) => {
    if (data.fulfilmentType === "delivery") {
      if (!data.deliveryAddress?.address || data.deliveryAddress.address.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a complete delivery address",
          path: ["deliveryAddress", "address"],
        });
      }
      if (!data.deliveryAddress?.city || data.deliveryAddress.city.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "City is required for delivery",
          path: ["deliveryAddress", "city"],
        });
      }
    }
  });

export const liteBookingCreateSchema = z.object({
  businessSlug: z.string().trim().min(2),
  idempotencyKey: z.string().trim().min(8).max(120),
  serviceItemId: z.string().uuid("Please select a valid service"),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  slotStartTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time slot"),
  customerName: z.string().trim().min(2, "Please enter your name").max(120),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Please enter a valid mobile number")
    .max(20),
  customerEmail: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(500).optional(),
});

export const liteFulfilmentSettingsSchema = z.object({
  pickup_enabled: z.boolean(),
  delivery_enabled: z.boolean(),
  dine_in_enabled: z.boolean(),
  pickup_instructions: z.string().trim().max(400).optional().or(z.literal("")),
  estimated_prep_minutes: z.coerce.number().int().min(1).max(480),
  delivery_fee: z.coerce.number().min(0).max(10000),
  packing_charge: z.coerce.number().min(0).max(5000).optional().default(0),
  free_delivery_above: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).max(100000).nullable()
  ),
  service_area_cities: z.string().trim().max(500).optional().or(z.literal("")),
  service_area_postal_codes: z.string().trim().max(500).optional().or(z.literal("")),
  tax_percentage: z.coerce.number().min(0).max(50),
  pay_at_shop_enabled: z.boolean(),
  cod_enabled: z.boolean(),
  online_payment_enabled: z.boolean(),
});

export const liteBookingRulesSchema = z.object({
  working_days: z.array(z.number().int().min(0).max(6)).min(1),
  open_time: z.string().regex(/^\d{2}:\d{2}$/),
  close_time: z.string().regex(/^\d{2}:\d{2}$/),
  break_start: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  break_end: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  slot_duration_minutes: z.coerce.number().int().min(10).max(240),
  max_bookings_per_slot: z.coerce.number().int().min(1).max(50),
  advance_booking_days: z.coerce.number().int().min(1).max(90),
  min_notice_minutes: z.coerce.number().int().min(0).max(10080),
  buffer_minutes: z.coerce.number().int().min(0).max(120),
  booking_auto_confirm: z.boolean(),
  booking_cancellation_hours: z.coerce.number().int().min(0).max(168),
});

export type LiteStorefrontCheckoutInput = z.infer<typeof liteStorefrontCheckoutSchema>;
export type LiteBookingCreateInput = z.infer<typeof liteBookingCreateSchema>;
