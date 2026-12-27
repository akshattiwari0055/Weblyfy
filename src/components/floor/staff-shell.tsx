"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  ClipboardList,
  History,
  LayoutGrid,
  LogOut,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/services/auth-actions";
import type { RestaurantOutlet } from "@/types/database";

interface StaffShellProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  connectionState?: "connected" | "reconnecting" | "offline";
  children: React.ReactNode;
}

const STAFF_NAV = [
  { label: "Live Floor", href: "/staff/floor", icon: LayoutGrid },
  { label: "Service Queue", href: "/staff/requests", icon: Bell },
  { label: "Orders", href: "/staff/orders", icon: ClipboardList },
  { label: "History", href: "/staff/floor/history", icon: History },
];

export function StaffShell({
  outlet,
  outlets,
  staffName,
  isManager,
  connectionState = "connected",
  children,
}: StaffShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await signOutAction();
    toast.success("Signed out");
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            {isManager && (
              <Button asChild variant="ghost" size="icon" title="Owner Dashboard">
                <Link href="/dashboard">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            )}
            <Link href="/staff/floor">
              <WeblyfyLogo size="sm" />
            </Link>

            {outlets.length > 1 ? (
              <select
                value={outlet.id}
                onChange={(e) =>
                  router.push(`${pathname}?outlet=${e.target.value}`)
                }
                className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium"
              >
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            ) : (
              <Badge variant="outline" className="font-medium">
                {outlet.name}
              </Badge>
            )}

            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                connectionState === "connected"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              )}
            >
              {connectionState === "offline" ? (
                <WifiOff className="h-3 w-3" />
              ) : (
                <Wifi className="h-3 w-3" />
              )}
              {connectionState === "connected" ? "Live" : "Syncing"}
            </span>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {STAFF_NAV.map((item) => {
              const active =
                item.href === "/staff/floor"
                  ? pathname === "/staff/floor"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={`${item.href}?outlet=${outlet.id}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap",
                    active
                      ? "bg-[#E62E4D] text-white"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Badge variant="secondary" className="hidden md:inline-flex">
              {staffName}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => void handleSignOut()}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:p-6">
        {children}
      </main>
    </div>
  );
}
