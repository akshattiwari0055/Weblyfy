export function computeSalesMetrics(
  orders: Array<{
    id: string;
    total_amount: number;
    subtotal_amount?: number | null;
    tax_amount?: number | null;
    discount_amount?: number | null;
    order_type?: string | null;
    status: string;
    customer_id?: string | null;
    created_at: string;
    outlet_id: string;
  }>,
  payments: Array<{ amount: number; payment_method: string; status: string }>
) {
  const validOrders = orders.filter((o) => o.status !== "cancelled");
  const grossSales = validOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const discounts = validOrders.reduce((s, o) => s + Number(o.discount_amount || 0), 0);
  const taxCollected = validOrders.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
  const refunds = payments
    .filter((p) => p.status === "refunded")
    .reduce((s, p) => s + Number(p.amount || 0), 0);
  const netSales = Math.max(0, grossSales - taxCollected - refunds);
  const totalOrders = validOrders.length;
  const averageOrderValue = totalOrders > 0 ? grossSales / totalOrders : 0;

  const customerCounts = new Map<string, number>();
  for (const o of validOrders) {
    if (o.customer_id) {
      customerCounts.set(o.customer_id, (customerCounts.get(o.customer_id) ?? 0) + 1);
    }
  }
  const uniqueCustomers = customerCounts.size;
  const repeatCustomers = Array.from(customerCounts.values()).filter((c) => c > 1).length;
  const repeatRate = uniqueCustomers > 0 ? (repeatCustomers / uniqueCustomers) * 100 : 0;

  return {
    grossSales,
    netSales,
    totalOrders,
    averageOrderValue,
    uniqueCustomers,
    repeatRate,
    discounts,
    refunds,
    taxCollected,
  };
}
