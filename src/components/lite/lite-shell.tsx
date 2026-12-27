"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  History,
  Home,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Volume2,
} from "lucide-react";
import type { AuthContext } from "@/lib/auth/session";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { playWhistleOrderSound, unlockAudioContext } from "@/lib/utils/ui-sound";
import { signOutAction } from "@/services/auth-actions";
import { toast } from "sonner";
import { GuideLauncher, GuideProvider } from "@/components/guide/guide-provider";

const LITE_NAV = [
  { label: "Home", href: "/dashboard/lite", icon: Home, tour: "dashboard-overview" },
  { label: "Orders", href: "/dashboard/lite/orders", icon: ShoppingBag, tour: "dashboard-orders" },
  { label: "AI Insights", href: "/dashboard/lite/insights", icon: TrendingUp },
  { label: "Bookings", href: "/dashboard/lite/bookings", icon: CalendarCheck, tour: "bookings" },
  { label: "History", href: "/dashboard/lite/history", icon: History },
  { label: "Customers", href: "/dashboard/lite/customers", icon: Users },
  { label: "Notifications", href: "/dashboard/lite/notifications", icon: Bell, tour: "notifications" },
  { label: "Products", href: "/dashboard/business-page/catalogue", icon: Package, tour: "sidebar-products" },
  { label: "My Business", href: "/dashboard/business-page", icon: Store, tour: "business-profile" },
  { label: "Settings", href: "/dashboard/lite/settings", icon: Settings, tour: "settings" },
  { label: "Upgrade to Pro", href: "/dashboard/upgrade", icon: Sparkles },
];

export function LiteShell({
  authContext,
  children,
}: {
  authContext: AuthContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const org = authContext.activeOrganisation;
  const orgName = org?.name ?? "My Business";

  React.useEffect(() => {
    const onGesture = () => unlockAudioContext();
    window.addEventListener("touchstart", onGesture, { passive: true });
    window.addEventListener("click", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onGesture);
      window.removeEventListener("click", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, []);

  React.useEffect(() => {
    if (!org?.id) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`lite-shell-orders-${org.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `organisation_id=eq.${org.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            playWhistleOrderSound();
            const row = payload.new as { order_number?: string } | undefined;
            toast.success(
              row?.order_number
                ? `New order ${row.order_number} received!`
                : "New customer order received!"
            );
            React.startTransition(() => router.refresh());
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [org?.id, router]);
  const interactionMode = org?.interaction_mode ?? "ordering";
  const supportsOrdering = interactionMode === "ordering" || interactionMode === "both";
  const supportsBookings = interactionMode === "booking" || interactionMode === "both";

  const visibleNav = LITE_NAV.filter((item) => {
    if (item.href === "/dashboard/lite/orders") return supportsOrdering;
    if (item.href === "/dashboard/lite/bookings") return supportsBookings;
    return true;
  });

  const visibleMobileNav = [
    { label: "Home", href: "/dashboard/lite", icon: Home },
    ...(supportsOrdering
      ? [{ label: "Orders", href: "/dashboard/lite/orders", icon: ShoppingBag }]
      : []),
    ...(supportsBookings
      ? [{ label: "Bookings", href: "/dashboard/lite/bookings", icon: CalendarCheck }]
      : []),
    { label: "Products", href: "/dashboard/business-page/catalogue", icon: Package },
    { label: "Insights", href: "/dashboard/lite/insights", icon: TrendingUp },
    { label: "Business", href: "/dashboard/business-page", icon: Store },
    ...(!supportsOrdering || !supportsBookings
      ? [{ label: "Settings", href: "/dashboard/lite/settings", icon: Settings }]
      : []),
  ].slice(0, 5);

  return (
    <GuideProvider
      businessId={org?.id ?? ""}
      businessName={orgName}
      businessMode="lite"
      businessType={org?.business_type ?? "other"}
      interactionMode={org?.interaction_mode ?? "ordering"}
    >
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F8FAFC] pb-20 md:pb-0 md:flex">
      {/* Desktop Compact Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-[#E5E7EB] dark:md:border-[#263244] md:bg-white dark:md:bg-[#111827]">
        <div className="flex h-16 items-center gap-2 border-b border-[#E5E7EB] dark:border-[#263244] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E4D] font-bold text-white">
            W
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
              WEBLYFY
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E62E4D]">
              Lite
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const active =
              item.href === "/dashboard/lite"
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                data-tour={item.tour}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[#FFF1F3] text-[#E62E4D] font-semibold dark:bg-[#E62E4D]/15"
                    : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:bg-[#182131] dark:hover:text-[#F8FAFC]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E5E7EB] dark:border-[#263244] p-3">
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:bg-[#182131] dark:hover:text-[#F8FAFC]"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] px-4 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E62E4D] text-xs font-bold text-white md:hidden">
              W
            </span>
            <p className="truncate text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {orgName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                unlockAudioContext();
                playWhistleOrderSound(true);
                toast.success("Order ring sound is active!");
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2 text-xs font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827] dark:border-[#263244] dark:text-[#94A3B8]"
              title="Tap to enable & test order ring sound"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#E62E4D]" />
              <span className="hidden sm:inline">Test Ring</span>
            </button>
            <GuideLauncher className="h-8 text-xs" />
            <Link
              href="/dashboard/lite/notifications"
              className="rounded-lg p-1.5 text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8] md:hidden"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <form action={signOutAction} className="md:hidden">
              <button
                type="submit"
                className="rounded-lg p-1.5 text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8]"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] md:hidden">
        {visibleMobileNav.map((item) => {
          const active =
            item.href === "/dashboard/lite"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const tourAttr =
            item.href === "/dashboard/lite"
              ? "dashboard-overview"
              : item.href === "/dashboard/lite/orders"
                ? "dashboard-orders"
                : item.href === "/dashboard/lite/bookings"
                  ? "bookings"
                  : item.href === "/dashboard/business-page/catalogue"
                    ? "sidebar-products"
                    : "business-profile";
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              data-tour={tourAttr}
              className={cn(
                "flex min-h-[54px] touch-manipulation select-none flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium active:scale-95",
                active
                  ? "text-[#E62E4D]"
                  : "text-[#64748B] dark:text-[#94A3B8]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
    </GuideProvider>
  );
}
