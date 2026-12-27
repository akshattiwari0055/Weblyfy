"use server";

import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { TABLE_SHAPE_OPTIONS } from "@/constants/tables";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  diningSectionSchema,
  floorLayoutSaveSchema,
  tableSchema,
  tableStatusUpdateSchema,
  type DiningSectionInput,
  type FloorLayoutSaveInput,
  type TableInput,
  type TableStatusUpdateInput,
} from "@/lib/validations/tables";

const STATUS_ROLES = [
  "hotel_owner",
  "restaurant_owner",
  "restaurant_manager",
  "waiter",
  "cashier",
] as const;

async function requireOutletAccess(
  outletId: string,
  allowStaff = false
) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.activeOrganisation || !ctx.activeMembership) {
    return { error: "Authorised organisation membership required." as const };
  }

  if (ctx.activeOrganisation.status !== "approved") {
    return { error: "Organisation must be approved." as const };
  }

  const belongs = ctx.outlets.some((o) => o.id === outletId);
  if (!belongs) {
    return { error: "Outlet does not belong to your active organisation." as const };
  }

  const role = ctx.activeMembership.role;
  const allowed = allowStaff
    ? (STATUS_ROLES as readonly string[]).includes(role)
    : MANAGEMENT_ROLES.includes(role);

  if (!ctx.isPlatformAdmin && !allowed) {
    return { error: "Insufficient permissions for this action." as const };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." as const };

  return {
    supabase,
    ctx,
    organisationId: ctx.activeOrganisation.id,
  };
}

export async function createSectionAction(input: DiningSectionInput) {
  const parsed = diningSectionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid section." };
  }

  const auth = await requireOutletAccess(parsed.data.outletId);
  if ("error" in auth) return { error: auth.error };

  const { count } = await auth.supabase
    .from("dining_sections")
    .select("id", { count: "exact", head: true })
    .eq("outlet_id", parsed.data.outletId);

  const { data, error } = await auth.supabase
    .from("dining_sections")
    .insert({
      organisation_id: auth.organisationId,
      outlet_id: parsed.data.outletId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      is_active: parsed.data.is_active,
      display_order: count ?? 0,
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return { error: "A section with that name already exists in this outlet." };
    }
    return { error: error?.message ?? "Could not create section." };
  }

  revalidatePath("/dashboard/tables");
  return { success: true, sectionId: data.id };
}

export async function updateSectionAction(
  sectionId: string,
  input: DiningSectionInput
) {
  const parsed = diningSectionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid section." };
  }

  const auth = await requireOutletAccess(parsed.data.outletId);
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("dining_sections")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      is_active: parsed.data.is_active,
    })
    .eq("id", sectionId)
    .eq("outlet_id", parsed.data.outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tables");
  return { success: true };
}

export async function deleteSectionAction(
  sectionId: string,
  outletId: string
) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  const { count } = await auth.supabase
    .from("restaurant_tables")
    .select("id", { count: "exact", head: true })
    .eq("section_id", sectionId);

  if ((count ?? 0) > 0) {
    return {
      error: `Cannot delete section containing ${count} table(s). Reassign or remove tables first.`,
    };
  }

  const { error } = await auth.supabase
    .from("dining_sections")
    .delete()
    .eq("id", sectionId)
    .eq("outlet_id", outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tables");
  return { success: true };
}

export async function reorderSectionsAction(
  outletId: string,
  orderedIds: string[]
) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  for (let i = 0; i < orderedIds.length; i++) {
    await auth.supabase
      .from("dining_sections")
      .update({ display_order: i })
      .eq("id", orderedIds[i])
      .eq("outlet_id", outletId)
      .eq("organisation_id", auth.organisationId);
  }

  revalidatePath("/dashboard/tables");
  return { success: true };
}

export async function createTableAction(input: TableInput) {
  const parsed = tableSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid table." };
  }

  const auth = await requireOutletAccess(parsed.data.outletId);
  if ("error" in auth) return { error: auth.error };

  const shapeMeta =
    TABLE_SHAPE_OPTIONS.find((s) => s.value === parsed.data.shape) ??
    TABLE_SHAPE_OPTIONS[0];

  const { count } = await auth.supabase
    .from("restaurant_tables")
    .select("id", { count: "exact", head: true })
    .eq("outlet_id", parsed.data.outletId);

  const idx = count ?? 0;
  const col = idx % 6;
  const row = Math.floor(idx / 6);

  const { data, error } = await auth.supabase
    .from("restaurant_tables")
    .insert({
      organisation_id: auth.organisationId,
      outlet_id: parsed.data.outletId,
      section_id: parsed.data.section_id,
      table_number: parsed.data.table_number,
      capacity: parsed.data.capacity,
      shape: parsed.data.shape,
      is_active: parsed.data.is_active,
      pos_x: 40 + col * 150,
      pos_y: 40 + row * 130,
      width: shapeMeta.defaultWidth,
      height: shapeMeta.defaultHeight,
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return { error: "Table identifier must be unique within this outlet." };
    }
    return { error: error?.message ?? "Could not create table." };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true, tableId: data.id };
}

export async function updateTableAction(tableId: string, input: TableInput) {
  const parsed = tableSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid table." };
  }

  const auth = await requireOutletAccess(parsed.data.outletId);
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("restaurant_tables")
    .update({
      section_id: parsed.data.section_id,
      table_number: parsed.data.table_number,
      capacity: parsed.data.capacity,
      shape: parsed.data.shape,
      is_active: parsed.data.is_active,
    })
    .eq("id", tableId)
    .eq("outlet_id", parsed.data.outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) {
    if (error.code === "23505") {
      return { error: "Table identifier must be unique within this outlet." };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true };
}

export async function duplicateTableAction(tableId: string, outletId: string) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  const { data: src } = await auth.supabase
    .from("restaurant_tables")
    .select("*")
    .eq("id", tableId)
    .eq("outlet_id", outletId)
    .eq("organisation_id", auth.organisationId)
    .single();

  if (!src) return { error: "Table not found." };

  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const { error } = await auth.supabase.from("restaurant_tables").insert({
    organisation_id: auth.organisationId,
    outlet_id: outletId,
    section_id: src.section_id,
    table_number: `${src.table_number}-${suffix}`,
    capacity: src.capacity,
    shape: src.shape,
    is_active: src.is_active,
    pos_x: src.pos_x + 30,
    pos_y: src.pos_y + 30,
    width: src.width,
    height: src.height,
    rotation: src.rotation,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true };
}

export async function deleteTableAction(tableId: string, outletId: string) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("restaurant_tables")
    .delete()
    .eq("id", tableId)
    .eq("outlet_id", outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true };
}

export async function saveFloorLayoutAction(input: FloorLayoutSaveInput) {
  const parsed = floorLayoutSaveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid layout." };
  }

  const auth = await requireOutletAccess(parsed.data.outletId);
  if ("error" in auth) return { error: auth.error };

  for (const t of parsed.data.tables) {
    const { error } = await auth.supabase
      .from("restaurant_tables")
      .update({
        pos_x: t.pos_x,
        pos_y: t.pos_y,
        width: t.width,
        height: t.height,
        rotation: t.rotation,
        shape: t.shape,
      })
      .eq("id", t.id)
      .eq("outlet_id", parsed.data.outletId)
      .eq("organisation_id", auth.organisationId);

    if (error) return { error: error.message };
  }

  await auth.supabase
    .from("floor_layouts")
    .upsert({ outlet_id: parsed.data.outletId }, { onConflict: "outlet_id" });

  revalidatePath("/dashboard/tables");
  return { success: true };
}

export async function updateTableStatusAction(
  outletId: string,
  input: TableStatusUpdateInput
) {
  const parsed = tableStatusUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid status update." };
  }

  const auth = await requireOutletAccess(outletId, true);
  if ("error" in auth) return { error: auth.error };

  const { data: current } = await auth.supabase
    .from("restaurant_tables")
    .select("id, status, version")
    .eq("id", parsed.data.tableId)
    .eq("outlet_id", outletId)
    .eq("organisation_id", auth.organisationId)
    .single();

  if (!current) return { error: "Table not found." };

  if (current.version !== parsed.data.expectedVersion) {
    return {
      error:
        "Table status was updated by another staff member. Refreshing latest state.",
    };
  }

  const { data: updated, error } = await auth.supabase
    .from("restaurant_tables")
    .update({
      status: parsed.data.status,
      version: current.version + 1,
    })
    .eq("id", parsed.data.tableId)
    .eq("version", parsed.data.expectedVersion)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    return {
      error:
        error?.message ??
        "Concurrent update detected. Please refresh and try again.",
    };
  }

  await auth.supabase.from("table_status_history").insert({
    table_id: parsed.data.tableId,
    changed_by: auth.ctx.userId,
    from_status: current.status,
    to_status: parsed.data.status,
    note: parsed.data.note || null,
  });

  revalidatePath("/dashboard/tables");
  return { success: true };
}

export async function regenerateTableQrAction(
  tableId: string,
  outletId: string
) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  await auth.supabase
    .from("table_qr_tokens")
    .update({ is_active: false, revoked_at: new Date().toISOString() })
    .eq("table_id", tableId)
    .eq("outlet_id", outletId)
    .eq("is_active", true);

  const { data, error } = await auth.supabase
    .from("table_qr_tokens")
    .insert({
      organisation_id: auth.organisationId,
      outlet_id: outletId,
      table_id: tableId,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not regenerate QR token." };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true, qrToken: data };
}

export async function revokeTableQrAction(tableId: string, outletId: string) {
  const auth = await requireOutletAccess(outletId);
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("table_qr_tokens")
    .update({ is_active: false, revoked_at: new Date().toISOString() })
    .eq("table_id", tableId)
    .eq("outlet_id", outletId)
    .eq("is_active", true);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/tables/qr");
  return { success: true };
}
