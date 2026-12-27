import { z } from "zod";

export const transitionServiceRequestSchema = z.object({
  requestId: z.string().uuid("Invalid request ID"),
  targetStatus: z.enum([
    "acknowledged",
    "in_progress",
    "completed",
    "dismissed",
  ]),
  assignWaiterId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(300).optional(),
});

export const assignWaiterSchema = z.object({
  tableId: z.string().uuid("Invalid table ID"),
  waiterProfileId: z.string().uuid("Invalid staff ID").nullable(),
});

export const markOrderServedSchema = z.object({
  orderId: z.string().uuid("Invalid order ID"),
  allowOverride: z.boolean().optional(),
});

export const transitionTableLifecycleSchema = z.object({
  tableId: z.string().uuid("Invalid table ID"),
  targetStatus: z.enum([
    "available",
    "occupied",
    "reserved",
    "cleaning",
    "out_of_service",
  ]),
});

export const addTableNoteSchema = z.object({
  tableId: z.string().uuid("Invalid table ID"),
  outletId: z.string().uuid("Invalid outlet ID"),
  note: z.string().trim().min(1, "Note cannot be empty").max(400),
});
