import type {
  BillingSettingsRecord,
  CashMovementRecord,
  CashRegisterSessionRecord,
  DiscountRuleRecord,
  InvoiceRecord,
  PaymentRecord,
  PublicBillPayload,
  RefundRecord,
} from "@/constants/billing";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requirePosOutletContext(requestedOutletId?: string) {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:pos", ctx.isPlatformAdmin)) {
    return { ctx, allowed: false as const, isManager: false, outlet: null };
  }
  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );
  const outlet =
    (requestedOutletId
      ? ctx.outlets.find((o) => o.id === requestedOutletId)
      : null) ??
    ctx.activeOutlet ??
    ctx.outlets[0] ??
    null;

  return { ctx, allowed: true as const, isManager, outlet };
}

export async function getPosMenuAndOrdersData(
  outletId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      categories: [] as Array<{ id: string; name: string }>,
      items: [] as Array<{
        id: string;
        category_id: string;
        name: string;
        image_url: string | null;
        base_price: number;
        discounted_price: number | null;
        use_variant_pricing: boolean;
        is_available: boolean;
        tags: string[];
        variants: Array<{ id: string; name: string; price: number }>;
        modifier_groups: Array<{
          id: string;
          name: string;
          is_required: boolean;
          min_selections: number;
          max_selections: number;
          options: Array<{ id: string; name: string; price: number }>;
        }>;
      }>,
      tables: [] as Array<{ id: string; table_number: string; status: string }>,
      activeOrders: [] as Array<{
        id: string;
        order_number: string;
        order_type: string;
        status: string;
        total_amount: number;
        currency: string;
        table_number: string | null;
        created_at: string;
        invoice_id: string | null;
        invoice_status: string | null;
      }>,
      heldCarts: [] as Array<{
        id: string;
        label: string;
        order_type: string;
        table_id: string | null;
        cart_payload: unknown;
        created_at: string;
      }>,
      settings: null as BillingSettingsRecord | null,
    };
  }

  const [
    catsRes,
    itemsRes,
    tablesRes,
    ordersRes,
    invoicesRes,
    heldRes,
    settingsRes,
  ] = await Promise.all([
    supabase
      .from("menu_categories")
      .select("id, name")
      .eq("organisation_id", organisationId)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select(
        `
        id, category_id, name, image_url, base_price, discounted_price,
        use_variant_pricing, is_available, availability_status, tags,
        variants:menu_item_variants ( id, name, price, is_available ),
        modifier_groups:modifier_groups (
          id, name, is_required, min_selections, max_selections,
          options:modifier_options ( id, name, price, is_available )
        )
      `
      )
      .eq("organisation_id", organisationId)
      .eq("is_available", true)
      .eq("availability_status", "available")
      .order("name", { ascending: true }),
    supabase
      .from("restaurant_tables")
      .select("id, table_number, status")
      .eq("outlet_id", outletId)
      .eq("is_active", true)
      .order("table_number", { ascending: true }),
    supabase
      .from("orders")
      .select(
        "id, order_number, order_type, status, total_amount, currency, created_at, table:restaurant_tables(table_number)"
      )
      .eq("outlet_id", outletId)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("invoices")
      .select("id, order_id, invoice_status")
      .eq("outlet_id", outletId),
    supabase
      .from("pos_held_carts")
      .select("*")
      .eq("outlet_id", outletId)
      .order("created_at", { ascending: false }),
    supabase
      .from("outlet_settings")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
  ]);

  const invByOrder = new Map<string, { id: string; status: string }>();
  for (const inv of (invoicesRes.data as Array<{
    id: string;
    order_id: string;
    invoice_status: string;
  }> | null) ?? []) {
    invByOrder.set(inv.order_id, { id: inv.id, status: inv.invoice_status });
  }

  const rawOrders =
    (ordersRes.data as unknown as Array<{
      id: string;
      order_number: string;
      order_type: string;
      status: string;
      total_amount: number;
      currency: string;
      created_at: string;
      table: { table_number: string } | null;
    }> | null) ?? [];

  const rawItems =
    (itemsRes.data as unknown as Array<{
      id: string;
      category_id: string;
      name: string;
      image_url: string | null;
      base_price: number;
      discounted_price: number | null;
      use_variant_pricing: boolean;
      is_available: boolean;
      tags: string[];
      variants: Array<{
        id: string;
        name: string;
        price: number;
        is_available: boolean;
      }>;
      modifier_groups: Array<{
        id: string;
        name: string;
        is_required: boolean;
        min_selections: number;
        max_selections: number;
        options: Array<{
          id: string;
          name: string;
          price: number;
          is_available: boolean;
        }>;
      }>;
    }> | null) ?? [];

  return {
    categories: (catsRes.data as Array<{ id: string; name: string }> | null) ?? [],
    items: rawItems.map((it) => ({
      ...it,
      base_price: Number(it.base_price),
      discounted_price:
        it.discounted_price !== null ? Number(it.discounted_price) : null,
      variants: (it.variants ?? [])
        .filter((v) => v.is_available)
        .map((v) => ({ ...v, price: Number(v.price) })),
      modifier_groups: (it.modifier_groups ?? []).map((mg) => ({
        ...mg,
        options: (mg.options ?? [])
          .filter((o) => o.is_available)
          .map((o) => ({ ...o, price: Number(o.price) })),
      })),
    })),
    tables:
      (tablesRes.data as Array<{
        id: string;
        table_number: string;
        status: string;
      }> | null) ?? [],
    activeOrders: rawOrders.map((o) => {
      const inv = invByOrder.get(o.id);
      return {
        id: o.id,
        order_number: o.order_number,
        order_type: o.order_type ?? "dine_in",
        status: o.status,
        total_amount: Number(o.total_amount),
        currency: o.currency,
        table_number: o.table?.table_number ?? null,
        created_at: o.created_at,
        invoice_id: inv?.id ?? null,
        invoice_status: inv?.status ?? null,
      };
    }),
    heldCarts:
      (heldRes.data as Array<{
        id: string;
        label: string;
        order_type: string;
        table_id: string | null;
        cart_payload: unknown;
        created_at: string;
      }> | null) ?? [],
    settings: (settingsRes.data as BillingSettingsRecord | null) ?? null,
  };
}

export async function getBillingDashboardData(
  outletId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      invoices: [] as InvoiceRecord[],
      payments: [] as PaymentRecord[],
      refunds: [] as RefundRecord[],
      discounts: [] as DiscountRuleRecord[],
      registerSession: null as CashRegisterSessionRecord | null,
      registerHistory: [] as CashRegisterSessionRecord[],
      movements: [] as CashMovementRecord[],
      settings: null as BillingSettingsRecord | null,
    };
  }

  const [invRes, payRes, refRes, discRes, regRes, settingsRes] =
    await Promise.all([
      supabase
        .from("invoices")
        .select("*")
        .eq("outlet_id", outletId)
        .order("issued_at", { ascending: false })
        .limit(100),
      supabase
        .from("payments")
        .select("*")
        .eq("outlet_id", outletId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("refunds")
        .select("*")
        .eq("outlet_id", outletId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("discount_rules")
        .select("*")
        .eq("organisation_id", organisationId)
        .order("created_at", { ascending: false }),
      supabase
        .from("cash_register_sessions")
        .select("*")
        .eq("outlet_id", outletId)
        .order("opened_at", { ascending: false })
        .limit(20),
      supabase
        .from("outlet_settings")
        .select("*")
        .eq("outlet_id", outletId)
        .maybeSingle(),
    ]);

  const invoices = ((invRes.data as InvoiceRecord[] | null) ?? []).map((i) => ({
    ...i,
    subtotal: Number(i.subtotal),
    discount_total: Number(i.discount_total),
    taxable_total: Number(i.taxable_total),
    cgst_amount: Number(i.cgst_amount),
    sgst_amount: Number(i.sgst_amount),
    igst_amount: Number(i.igst_amount),
    tax_total: Number(i.tax_total),
    service_charge: Number(i.service_charge),
    grand_total: Number(i.grand_total),
    amount_paid: Number(i.amount_paid),
    amount_due: Number(i.amount_due),
  }));

  const invMap = new Map(invoices.map((i) => [i.id, i.invoice_number]));

  const payments = ((payRes.data as PaymentRecord[] | null) ?? []).map((p) => ({
    ...p,
    amount: Number(p.amount),
    invoice_number: invMap.get(p.invoice_id) ?? "-",
  }));

  const refunds = ((refRes.data as RefundRecord[] | null) ?? []).map((r) => ({
    ...r,
    amount: Number(r.amount),
    invoice_number: invMap.get(r.invoice_id) ?? "-",
  }));

  const registerHistory = (
    (regRes.data as CashRegisterSessionRecord[] | null) ?? []
  ).map((s) => ({
    ...s,
    opening_balance: Number(s.opening_balance),
    closing_balance:
      s.closing_balance !== null ? Number(s.closing_balance) : null,
    expected_balance:
      s.expected_balance !== null ? Number(s.expected_balance) : null,
    difference: s.difference !== null ? Number(s.difference) : null,
  }));

  const openSession = registerHistory.find((r) => r.status === "open") ?? null;
  let movements: CashMovementRecord[] = [];
  if (openSession) {
    const movRes = await supabase
      .from("cash_register_movements")
      .select("*")
      .eq("register_session_id", openSession.id)
      .order("created_at", { ascending: false });
    movements = ((movRes.data as CashMovementRecord[] | null) ?? []).map(
      (m) => ({
        ...m,
        amount: Number(m.amount),
      })
    );
  }

  return {
    invoices,
    payments,
    refunds,
    discounts: (discRes.data as DiscountRuleRecord[] | null) ?? [],
    registerSession: openSession,
    registerHistory,
    movements,
    settings: (settingsRes.data as BillingSettingsRecord | null) ?? null,
  };
}

export async function getInvoiceDetailById(invoiceId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [invRes, itemsRes, payRes] = await Promise.all([
    supabase.from("invoices").select("*").eq("id", invoiceId).maybeSingle(),
    supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId),
    supabase
      .from("payments")
      .select("*")
      .eq("invoice_id", invoiceId)
      .order("created_at", { ascending: false }),
  ]);

  if (!invRes.data) return null;

  const inv = invRes.data as InvoiceRecord;
  return {
    invoice: {
      ...inv,
      subtotal: Number(inv.subtotal),
      discount_total: Number(inv.discount_total),
      taxable_total: Number(inv.taxable_total),
      cgst_amount: Number(inv.cgst_amount),
      sgst_amount: Number(inv.sgst_amount),
      igst_amount: Number(inv.igst_amount),
      tax_total: Number(inv.tax_total),
      service_charge: Number(inv.service_charge),
      grand_total: Number(inv.grand_total),
      amount_paid: Number(inv.amount_paid),
      amount_due: Number(inv.amount_due),
      items: (itemsRes.data as InvoiceRecord["items"]) ?? [],
    },
    payments: ((payRes.data as PaymentRecord[] | null) ?? []).map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
  };
}

export async function getPublicBillByToken(
  token: string
): Promise<PublicBillPayload | null> {
  if (!token || token.trim().length < 8) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_public_bill_by_token", {
    p_token: token.trim(),
  });

  if (error || !data) return null;
  return data as PublicBillPayload;
}
