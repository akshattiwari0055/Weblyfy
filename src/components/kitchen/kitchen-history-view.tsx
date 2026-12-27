"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import type { KitchenHistoryRow } from "@/constants/kitchen";
import { formatMoney } from "@/constants/ordering";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface KitchenHistoryViewProps {
  outlet: RestaurantOutlet;
  rows: KitchenHistoryRow[];
  total: number;
  page: number;
  pageSize: number;
  initialQuery: string;
  initialStatus: string;
  initialDate: string;
}

function getPrepMinutes(row: KitchenHistoryRow): string {
  const start = row.prep_started_at ?? row.created_at;
  const end = row.ready_at ?? row.completed_at ?? row.cancelled_at;
  if (!start || !end) return "-";
  const mins = Math.max(
    0,
    Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000)
  );
  return `${mins} min`;
}

export function KitchenHistoryView({
  outlet,
  rows,
  total,
  page,
  pageSize,
  initialQuery,
  initialStatus,
  initialDate,
}: KitchenHistoryViewProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState(initialQuery);
  const [status, setStatus] = React.useState(initialStatus);
  const [dateFrom, setDateFrom] = React.useState(initialDate);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function applyFilters(nextPage = 1) {
    const params = new URLSearchParams();
    params.set("outlet", outlet.id);
    if (query.trim()) params.set("q", query.trim());
    if (status !== "all") params.set("status", status);
    if (dateFrom) params.set("date", dateFrom);
    if (nextPage > 1) params.set("page", String(nextPage));
    router.push(`/kitchen/history?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F8FAFC] pb-12">
      <header className="border-b border-[#263244] bg-[#111827] px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-[#94A3B8] hover:bg-[#182131] hover:text-white"
            >
              <Link href={`/kitchen?outlet=${outlet.id}`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Live Kitchen
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-bold">Kitchen Order History</h1>
              <p className="text-xs text-[#94A3B8]">
                {outlet.name} • {total} historical order
                {total === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-5">
        {/* Filters */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(1);
          }}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#263244] bg-[#111827] p-4"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order # (e.g. WBL-...)"
              className="border-[#263244] bg-[#0B0F19] pl-9 text-white"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-md border border-[#263244] bg-[#0B0F19] px-3 text-sm text-white"
          >
            <option value="all">All Finished</option>
            <option value="served">Served</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Rejected / Cancelled</option>
          </select>

          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-40 border-[#263244] bg-[#0B0F19] text-white"
          />

          <Button
            type="submit"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            Apply
          </Button>
        </form>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#263244] bg-[#111827]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#263244] bg-[#182131] text-xs uppercase text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Prep Duration</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Date / Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263244]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-xs text-[#94A3B8]"
                  >
                    No historical kitchen orders match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#182131]/60">
                    <td className="px-4 py-3 font-mono font-semibold text-white">
                      #{row.order_number}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      Table {row.table_number}
                    </td>
                    <td className="px-4 py-3">{row.item_count}</td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          row.status === "cancelled"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        }
                      >
                        {row.status}
                      </Badge>
                      {row.rejection_reason && (
                        <p className="mt-1 text-xs text-rose-300">
                          {row.rejection_reason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {getPrepMinutes(row)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatMoney(row.total_amount, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#94A3B8]">
                      {new Date(row.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => applyFilters(page - 1)}
                className="border-[#263244] bg-[#111827] text-white"
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => applyFilters(page + 1)}
                className="border-[#263244] bg-[#111827] text-white"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
