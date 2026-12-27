import { z } from "zod";

export const transitionKitchenOrderSchema = z.object({
  orderId: z.string().uuid("Invalid order ID"),
  targetStatus: z.enum([
    "confirmed",
    "preparing",
    "ready",
    "served",
    "completed",
    "cancelled",
  ]),
  notes: z.string().trim().max(300).optional(),
  allowPartial: z.boolean().optional(),
});

export const setKitchenItemStatusSchema = z.object({
  orderItemId: z.string().uuid("Invalid order item ID"),
  status: z.enum(["pending", "preparing", "ready"]),
});

export const flagOrderDelaySchema = z.object({
  orderId: z.string().uuid("Invalid order ID"),
  isDelayed: z.boolean(),
  delayReason: z.string().trim().max(250).optional(),
});

export const kitchenStationSchema = z.object({
  outletId: z.string().uuid("Invalid outlet ID"),
  name: z.string().trim().min(2, "Station name must be at least 2 characters").max(60),
  stationType: z.enum([
    "main_kitchen",
    "grill",
    "bakery",
    "beverage",
    "dessert",
    "custom",
  ]),
  isDefault: z.boolean().default(false),
});

export const assignStationItemSchema = z.object({
  outletId: z.string().uuid("Invalid outlet ID"),
  menuItemId: z.string().uuid("Invalid menu item ID"),
  stationId: z.string().uuid("Invalid station ID").nullable(),
});

export const kitchenPreferencesSchema = z.object({
  outletId: z.string().uuid("Invalid outlet ID"),
  defaultPrepTargetMinutes: z.number().int().min(1).max(180),
  urgentThresholdMinutes: z.number().int().min(1).max(240),
  soundEnabled: z.boolean(),
  soundVolume: z.number().int().min(0).max(100),
  playReadySound: z.boolean(),
});
