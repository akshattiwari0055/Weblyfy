"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  LayoutGrid,
  Receipt,
  Store,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { RestaurantOutlet } from "@/types/database";

interface PosShellProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  children: React.ReactNode;
}

const POS_NAV = [
  { label: "POS Terminal", href: "/pos", icon: Store },
  { label: "Active Orders", href: "/pos/orders", icon: ClipboardList },
  { label: "Tables", href: "/pos/tables", icon: LayoutGrid },
];

export function PosShell({
  outlet,
  outlets,
  staffName,
  isManager,
  children,
}: PosShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1700px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            {isManager && (
              <Button asChild variant="ghost" size="icon" title="Dashboard">
                <Link href="/dashboard/billing">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            )}
            <Link href="/pos">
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
              <Badge variant="outline">{outlet.name}</Badge>
            )}
          </div>

          <nav className="flex items-center gap-1">
            {POS_NAV.map((item) => {
              const active =
                item.href === "/pos"
                  ? pathname === "/pos"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={`${item.href}?outlet=${outlet.id}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold",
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
            {isManager && (
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Receipt className="h-3.5 w-3.5" />
                Billing
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {staffName}
            </Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1700px] flex-1 p-4">
        {children}
      </main>
    </div>
  );
}
