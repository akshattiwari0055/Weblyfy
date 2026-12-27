"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CalendarOff,
  ChefHat,
  Clock,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/services/auth-actions";

interface EmployeePortalShellProps {
  staffName: string;
  canAccessFloor: boolean;
  canAccessKitchen: boolean;
  canAccessDashboard: boolean;
  children: React.ReactNode;
}

const PORTAL_NAV = [
  { label: "Dashboard", href: "/staff", icon: LayoutDashboard },
  { label: "My Profile", href: "/staff/profile", icon: User },
  { label: "My Shifts", href: "/staff/shifts", icon: Calendar },
  { label: "Attendance", href: "/staff/attendance", icon: Clock },
  { label: "Leave", href: "/staff/leave", icon: CalendarOff },
];

export function EmployeePortalShell({
  staffName,
  canAccessFloor,
  canAccessKitchen,
  canAccessDashboard,
  children,
}: EmployeePortalShellProps) {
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/staff">
              <WeblyfyLogo size="sm" />
            </Link>
            <Badge variant="outline" className="text-[11px]">
              Staff Portal
            </Badge>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {PORTAL_NAV.map((item) => {
              const active =
                item.href === "/staff"
                  ? pathname === "/staff"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap",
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
            {canAccessFloor && (
              <Link
                href="/staff/floor"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Live Floor
              </Link>
            )}
            {canAccessKitchen && (
              <Link
                href="/kitchen"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
              >
                <ChefHat className="h-3.5 w-3.5" />
                KDS
              </Link>
            )}
            {canAccessDashboard && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#E62E4D] hover:bg-muted whitespace-nowrap"
              >
                Owner Panel
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Badge variant="secondary" className="hidden sm:inline-flex">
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

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-6">
        {children}
      </main>
    </div>
  );
}
