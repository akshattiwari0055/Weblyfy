"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  Star,
  ThumbsDown,
  TrendingUp,
} from "lucide-react";
import { formatMoney } from "@/constants/ordering";

export interface LiteAiInsightsPayload {
  todaySales: number;
  todayOrdersCount: number;
  monthSales: number;
  monthOrdersCount: number;
  avgOrderValue: number;
  avgRating: number | null;
  totalFeedbackCount: number;
  topDishes: Array<{ name: string; quantity: number; revenue: number }>;
  dislikedFeedback: Array<{
    id: string;
    orderNumber: string;
    rating: number;
    comment: string | null;
    items: string[];
    submittedAt: string;
  }>;
  slowDishes: Array<{ name: string; price: number; quantitySold: number }>;
  recommendations: string[];
}

export function LiteInsightsView({
  businessName,
  insights,
}: {
  businessName: string;
  insights: LiteAiInsightsPayload;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F3] px-2.5 py-1 text-[11px] font-semibold text-[#E62E4D]">
            <Sparkles className="h-3.5 w-3.5" />
            AI Business Insights
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#111827]">
            Sales &amp; Dish Insights — {businessName}
          </h1>
          <p className="text-xs text-[#64748B]">
            Live daily &amp; monthly sales, best-selling dishes, and low-rated items at a glance.
          </p>
        </div>
        <Link
          href="/dashboard/lite/orders"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
        >
          View Orders <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Daily & Monthly Sales KPIs */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Today&apos;s Sale</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {formatMoney(insights.todaySales)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {insights.todayOrdersCount} {insights.todayOrdersCount === 1 ? "order" : "orders"} today
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Monthly Sale (30d)</span>
            <TrendingUp className="h-4 w-4 text-[#E62E4D]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {formatMoney(insights.monthSales)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {insights.monthOrdersCount} orders this month
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Avg Order Value</span>
            <ShoppingBag className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {formatMoney(insights.avgOrderValue)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Per non-cancelled order</p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Customer Rating</span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {insights.avgRating !== null ? `${insights.avgRating.toFixed(1)} ★` : "No ratings yet"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Based on {insights.totalFeedbackCount} reviews
          </p>
        </div>
      </div>

      {/* AI Smart Recommendations */}
      <section className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F3]/60 p-5 space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <Sparkles className="h-4 w-4 text-[#E62E4D]" />
          AI Summary &amp; Recommendations
        </h2>
        <ul className="space-y-1.5 text-xs text-[#334155]">
          {insights.recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E62E4D]" />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Most Selling Dishes */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <Award className="h-4 w-4 text-amber-500" />
              Most Selling Dishes (30d)
            </h2>
          </div>

          {insights.topDishes.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No dish sales recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {insights.topDishes.map((dish, idx) => (
                <div key={dish.name} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF1F3] text-xs font-bold text-[#E62E4D]">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#111827]">{dish.name}</p>
                      <p className="text-[11px] text-[#64748B]">{dish.quantity} sold</p>
                    </div>
                  </div>
                  <span className="font-bold text-[#111827]">{formatMoney(dish.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dishes Customers Didn't Like & Slow Movers */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <ThumbsDown className="h-4 w-4 text-rose-600" />
            Dishes Customers Disliked &amp; Slow Items
          </h2>

          {insights.dislikedFeedback.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                Low-Rated Orders (1–3 ★)
              </p>
              {insights.dislikedFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-[#111827]">
                    <span>
                      Order #{fb.orderNumber} • {fb.items.join(", ") || "Items"}
                    </span>
                    <span className="text-rose-700">{fb.rating} ★</span>
                  </div>
                  {fb.comment && <p className="text-[#475569]">&ldquo;{fb.comment}&rdquo;</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
              No low-rated (1–3 ★) feedback yet — customers are happy!
            </p>
          )}

          {insights.slowDishes.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Least Ordered Menu Items
              </p>
              <div className="divide-y divide-[#F1F5F9]">
                {insights.slowDishes.map((dish) => (
                  <div key={dish.name} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-[#111827]">{dish.name}</span>
                    <span className="text-[#64748B]">
                      {dish.quantitySold} sold • {formatMoney(dish.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
