"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  ClipboardList,
  Gift,
  LayoutDashboard,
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

const CUSTOMER_NAV = [
  { label: "Home", href: "/customer", icon: LayoutDashboard },
  { label: "Loyalty", href: "/customer/loyalty", icon: Award },
  { label: "Rewards", href: "/customer/rewards", icon: Gift },
  { label: "Orders", href: "/customer/orders", icon: ClipboardList },
  { label: "Preferences", href: "/customer/profile", icon: User },
];

export function CustomerShell({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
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
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link href="/customer">
              <WeblyfyLogo size="sm" />
            </Link>
            <Badge variant="outline" className="text-[11px]">
              Rewards
            </Badge>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {CUSTOMER_NAV.map((item) => {
              const active =
                item.href === "/customer"
                  ? pathname === "/customer"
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
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {name}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => void handleSignOut()}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 p-4 lg:p-6">
        {children}
      </main>
    </div>
  );
}
