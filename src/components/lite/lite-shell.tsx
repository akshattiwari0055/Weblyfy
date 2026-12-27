"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  Home,
  LogOut,
  Package,
  ShoppingBag,
  Store,
} from "lucide-react";
import type { AuthContext } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/services/auth-actions";

const LITE_NAV = [
  { label: "Home", href: "/dashboard/lite", icon: Home },
  { label: "Orders", href: "/dashboard/lite/orders", icon: ShoppingBag },
  { label: "Bookings", href: "/dashboard/lite/bookings", icon: CalendarCheck },
  { label: "Products", href: "/dashboard/business-page/catalogue", icon: Package },
  { label: "My Business", href: "/dashboard/business-page", icon: Store },
];

export function LiteShell({
  authContext,
  children,
}: {
  authContext: AuthContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const orgName = authContext.activeOrganisation?.name ?? "My Business";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] pb-20 md:pb-0 md:flex">
      {/* Desktop Compact Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-[#E5E7EB] md:bg-white">
        <div className="flex h-16 items-center gap-2 border-b border-[#E5E7EB] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E4D] font-bold text-white">
            W
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#111827]">WEBLYFY</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E62E4D]">
              Lite
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {LITE_NAV.map((item) => {
            const active =
              item.href === "/dashboard/lite"
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[#FFF1F3] text-[#E62E4D] font-semibold"
                    : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E5E7EB] p-3">
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E62E4D] text-xs font-bold text-white md:hidden">
              W
            </span>
            <p className="truncate text-sm font-semibold text-[#111827]">{orgName}</p>
          </div>
          <form action={signOutAction} className="md:hidden">
            <button
              type="submit"
              className="rounded-lg p-1.5 text-[#64748B] hover:text-[#111827]"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[#E5E7EB] bg-white md:hidden">
        {LITE_NAV.map((item) => {
          const active =
            item.href === "/dashboard/lite"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium",
                active ? "text-[#E62E4D]" : "text-[#64748B]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
