import { getOrganisationAnalytics } from "@/services/analytics-service";

export function isAiProviderConfigured(): boolean {
  return Boolean(
    process.env.OPENAI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
  );
}

export async function generateOrganisationInsights(
  organisationId: string,
  outletId?: string | null
) {
  const analytics = await getOrganisationAnalytics({
    organisationId,
    outletId,
    days: 30,
  });

  const aiConfigured = isAiProviderConfigured();
  const hasSufficientData = analytics.summary.totalOrders >= 3;

  const avgDailyRevenue = analytics.summary.grossSales / 30;
  const avgDailyOrders = analytics.summary.totalOrders / 30;

  const forecast7Days = hasSufficientData
    ? Math.round(avgDailyRevenue * 7)
    : null;
  const forecast30Days = hasSufficientData
    ? Math.round(avgDailyRevenue * 30)
    : null;

  const lowStockRecommendations = analytics.inventoryItems
    .filter(
      (i) =>
        Number(i.current_stock) <= Number(i.reorder_level || 0)
    )
    .map((i) => ({
      id: i.id,
      name: i.name,
      currentStock: Number(i.current_stock),
      reorderLevel: Number(i.reorder_level),
      unit: i.unit,
      suggestedOrderQty: Math.max(1, Number(i.reorder_level || 5) * 2 - Number(i.current_stock)),
    }));

  const itemStats = new Map<string, { name: string; qty: number; rev: number }>();
  for (const l of analytics.orderItems) {
    const key = l.menu_item_id || l.item_name;
    const prev = itemStats.get(key) ?? { name: l.item_name, qty: 0, rev: 0 };
    prev.qty += Number(l.quantity || 0);
    prev.rev += Number(l.total_price || 0);
    itemStats.set(key, prev);
  }
  const sortedMenu = Array.from(itemStats.values()).sort((a, b) => b.qty - a.qty);

  const atRiskCustomers = analytics.customers.filter(
    (c) => Number(c.total_orders || 0) >= 2 && Number(c.total_spent || 0) > 0
  );

  const highWastage = analytics.wastageLogs.reduce(
    (s, w) => s + Number(w.estimated_loss || 0),
    0
  );

  const anomalies: string[] = [];
  if (highWastage > 2000) {
    anomalies.push(
      `Elevated wastage detected in the last 30 days: INR ${highWastage.toFixed(2)}.`
    );
  }
  if (analytics.summary.refunds > analytics.summary.grossSales * 0.1 && analytics.summary.grossSales > 0) {
    anomalies.push("Refund ratio exceeds 10% of gross sales in the last 30 days.");
  }

  let aiSummary: string | null = null;
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && hasSufficientData) {
    try {
      const prompt = [
        "You are a senior restaurant operations analyst for Weblyfy Restaurant OS.",
        "Provide 3 concise, actionable bullet points (no markdown headers, under 90 words total) based ONLY on these aggregated 30-day metrics:",
        `- Gross Sales: INR ${analytics.summary.grossSales.toFixed(2)}`,
        `- Total Orders: ${analytics.summary.totalOrders}, AOV: INR ${analytics.summary.averageOrderValue.toFixed(2)}`,
        `- Repeat Rate: ${analytics.summary.repeatRate.toFixed(1)}%`,
        `- Low Stock Items: ${lowStockRecommendations.length}`,
        `- Top Dish: ${sortedMenu[0]?.name ?? "N/A"} (${sortedMenu[0]?.qty ?? 0} sold)`,
        `- Wastage Loss: INR ${highWastage.toFixed(2)}`,
      ].join("\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        aiSummary = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
      }
    } catch {
      aiSummary = null;
    }
  }

  return {
    aiConfigured,
    providerLabel: aiConfigured ? "Gemini 2.5 Flash + Statistical Engine" : "Rules-Based Statistical Engine (AI API Key Not Configured)",
    aiSummary,
    sourcePeriod: "Last 30 days",
    hasSufficientData,
    confidence: hasSufficientData ? (analytics.summary.totalOrders >= 30 ? "High" : "Medium") : "Insufficient Data",
    avgDailyOrders: Number(avgDailyOrders.toFixed(1)),
    forecast7Days,
    forecast30Days,
    lowStockRecommendations,
    topMenuItems: sortedMenu.slice(0, 5),
    lowMenuItems: sortedMenu.slice(-5).reverse(),
    atRiskCustomers: atRiskCustomers.slice(0, 10),
    anomalies,
  };
}
