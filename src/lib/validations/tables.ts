import { z } from "zod";

export const diningSectionSchema = z.object({
  outletId: z.string().uuid(),
  name: z.string().trim().min(1, "Section name is required").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  is_active: z.boolean().default(true),
});

export type DiningSectionInput = z.infer<typeof diningSectionSchema>;

export const tableSchema = z.object({
  outletId: z.string().uuid(),
  section_id: z.string().uuid("Select a dining section"),
  table_number: z.string().trim().min(1, "Table number is required").max(30),
  capacity: z.number().int().min(1).max(50),
  shape: z.enum(["square", "rectangle", "circle", "long_table"]),
  is_active: z.boolean().default(true),
});

export type TableInput = z.infer<typeof tableSchema>;

export const tableStatusUpdateSchema = z.object({
  tableId: z.string().uuid(),
  status: z.enum([
    "available",
    "occupied",
    "reserved",
    "cleaning",
    "out_of_service",
  ]),
  expectedVersion: z.number().int().min(1),
  note: z.string().trim().max(300).optional(),
});

export type TableStatusUpdateInput = z.infer<typeof tableStatusUpdateSchema>;

export const floorLayoutSaveSchema = z.object({
  outletId: z.string().uuid(),
  tables: z.array(
    z.object({
      id: z.string().uuid(),
      pos_x: z.number().int().min(0).max(3000),
      pos_y: z.number().int().min(0).max(3000),
      width: z.number().int().min(48).max(400),
      height: z.number().int().min(48).max(400),
      rotation: z.number().int().min(0).max(359),
      shape: z.enum(["square", "rectangle", "circle", "long_table"]),
    })
  ),
});

export type FloorLayoutSaveInput = z.infer<typeof floorLayoutSaveSchema>;
