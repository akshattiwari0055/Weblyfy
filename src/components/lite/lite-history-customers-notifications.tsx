"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  History,
  Phone,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  markAllLiteNotificationsReadAction,
  markLiteNotificationReadAction,
} from "@/services/lite-ops-actions";
import type { LiteCustomerSummary } from "@/services/lite-ops-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LiteHistoryView({
  orders,
  bookings,
}: {
  orders: Array<Record<string, unknown>>;
  bookings: Array<Record<string, unknown>>;
}) {
  const [tab, setTab] = React.useState<"orders" | "bookings">("orders");
  const [q, setQ] = React.useState("");

  const filteredOrders = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (!term) return true;
      return (
        String(o.order_number ?? "").toLowerCase().includes(term) ||
        String(o.customer_name ?? "").toLowerCase().includes(term) ||
        String(o.customer_phone ?? "").toLowerCase().includes(term)
      );
    });
  }, [orders, q]);

  const filteredBookings = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return bookings.filter((b) => {
      if (!term) return true;
      return (
        String(b.booking_number ?? "").toLowerCase().includes(term) ||
        String(b.customer_name ?? "").toLowerCase().includes(term) ||
        String(b.customer_phone ?? "").toLowerCase().includes(term)
      );
    });
  }, [bookings, q]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
          Order &amp; Booking History
        </h1>
        <p className="text-xs text-[#64748B]">
          Search past orders and appointments by customer name, phone, or number.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold",
              tab === "orders"
                ? "bg-[#111827] text-white"
                : "border border-[#E5E7EB] bg-white text-[#64748B]"
            )}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("bookings")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold",
              tab === "bookings"
                ? "bg-[#111827] text-white"
                : "border border-[#E5E7EB] bg-white text-[#64748B]"
            )}
          >
            Bookings ({bookings.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, or #..."
            className="h-9 bg-white pl-9 text-xs"
          />
        </div>
      </div>

      {tab === "orders" ? (
        filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center text-xs text-[#64748B]">
            <History className="mx-auto mb-2 h-8 w-8 text-[#94A3B8]" />
            No order history found.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredOrders.map((o) => (
              <Link
                key={String(o.id)}
                href={`/dashboard/lite/orders/${String(o.id)}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
              >
                <div>
                  <p className="text-sm font-bold">
                    #{String(o.order_number)} • {String(o.customer_name ?? "Customer")}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {String(o.customer_phone ?? "")} •{" "}
                    {new Date(String(o.created_at)).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">
                    {formatMoney(Number(o.total_amount ?? 0))}
                  </p>
                  <Badge variant="outline" className="capitalize text-[11px]">
                    {String(o.lite_status ?? "new").replace(/_/g, " ")}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center text-xs text-[#64748B]">
          No booking history found.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredBookings.map((b) => (
            <Link
              key={String(b.id)}
              href={`/dashboard/lite/bookings/${String(b.id)}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
            >
              <div>
                <p className="text-sm font-bold">
                  #{String(b.booking_number)} • {String(b.service_name_snapshot)}
                </p>
                <p className="text-xs text-[#64748B]">
                  {String(b.customer_name)} • {String(b.booking_date)} at{" "}
                  {String(b.slot_start_time)}
                </p>
              </div>
              <Badge variant="outline" className="capitalize text-[11px]">
                {String(b.status ?? "pending").replace(/_/g, " ")}
              </Badge>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function LiteCustomersView({
  customers,
}: {
  customers: LiteCustomerSummary[];
}) {
  const [q, setQ] = React.useState("");
  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term) ||
        (c.email ?? "").toLowerCase().includes(term)
    );
  }, [customers, q]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            Customers
          </h1>
          <p className="text-xs text-[#64748B]">
            Customers who have placed orders or booked appointments with your business.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or phone..."
            className="h-9 bg-white pl-9 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center space-y-2">
          <Users className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="text-sm font-semibold">No customers yet</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((c) => (
            <div
              key={c.key}
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{c.name}</p>
                  <p className="text-xs text-[#64748B]">{c.phone || "No phone"}</p>
                </div>
                {c.phone && (
                  <Button asChild size="icon" variant="outline" className="h-8 w-8">
                    <a href={`tel:${c.phone}`} aria-label={`Call ${c.name}`}>
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] text-[#64748B]">
                <span>{c.completedOrders} completed orders</span>
                <span>•</span>
                <span>{c.totalBookings} bookings</span>
                <span>•</span>
                <span>Spent {formatMoney(c.totalSpent)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function LiteNotificationsView({
  notifications,
}: {
  notifications: Array<Record<string, unknown>>;
}) {
  const router = useRouter();
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function handleMarkRead(id: string) {
    const res = await markLiteNotificationReadAction(id);
    if (res.error) toast.error(res.error);
    else router.refresh();
  }

  async function handleMarkAll() {
    const res = await markAllLiteNotificationsReadAction();
    if (res.error) toast.error(res.error);
    else {
      toast.success("All notifications marked as read.");
      router.refresh();
    }
  }

  async function requestBrowserPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Browser notifications are not supported on this device.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      toast.success("Browser alerts enabled!");
    } else {
      toast.info("Browser alerts were not enabled.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            Notifications
          </h1>
          <p className="text-xs text-[#64748B]">
            {unreadCount} unread alert{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void requestBrowserPermission()}
          >
            <Bell className="mr-1.5 h-3.5 w-3.5" /> Enable Browser Alerts
          </Button>
          {unreadCount > 0 && (
            <Button type="button" size="sm" onClick={() => void handleMarkAll()}>
              <CheckCheck className="mr-1.5 h-3.5 w-3.5" /> Mark All Read
            </Button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center space-y-2">
          <Bell className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="text-sm font-semibold">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => {
            const read = Boolean(n.is_read);
            return (
              <div
                key={String(n.id)}
                className={cn(
                  "flex items-start justify-between gap-3 rounded-2xl border p-4",
                  read
                    ? "border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827]"
                    : "border-[#E62E4D]/30 bg-[#FFF1F3]/40 dark:bg-[#E62E4D]/10"
                )}
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{String(n.title)}</p>
                  <p className="text-xs text-[#64748B]">{String(n.message)}</p>
                  <p className="text-[11px] text-[#94A3B8]">
                    {new Date(String(n.created_at)).toLocaleString("en-IN")}
                  </p>
                </div>
                {!read && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleMarkRead(String(n.id))}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
