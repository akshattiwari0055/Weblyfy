"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  CreditCard,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AuthContext } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/services/auth-actions";

interface AdminNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Restaurants", href: "/admin/restaurants", icon: Building2 },
  { label: "Applications", href: "/admin/applications", icon: FileCheck2 },
  { label: "Outlets", href: "/admin/outlets", icon: Store },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: CreditCard },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Activity Logs", href: "/admin/activity", icon: Activity },
  { label: "Platform Settings", href: "/admin/settings", icon: Settings },
];

function getInitials(name: string, email: string): string {
  const source = name.trim() || email;
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface AdminShellProps {
  authContext: AuthContext;
  pendingApplicationsCount?: number;
  children: React.ReactNode;
}

export function AdminShell({
  authContext,
  pendingApplicationsCount = 0,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const displayName =
    authContext.profile?.full_name || authContext.email.split("@")[0] || "Admin";

  const activeItem =
    ADMIN_NAV_ITEMS.find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname.startsWith(item.href)
    ) ?? ADMIN_NAV_ITEMS[0];

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/admin/restaurants?q=${encodeURIComponent(q)}`);
  }

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#111827] text-[#F8FAFC]">
      {/* Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-[#263244] px-4",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          href="/admin"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
        >
          <WeblyfyLogo collapsed={collapsed} size="sm" />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse admin sidebar"
            className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#182131] hover:text-[#F8FAFC] cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Super Admin Badge */}
      {!collapsed && (
        <div className="border-b border-[#263244] px-4 py-3">
          <div className="flex items-center gap-2 rounded-lg border border-[#263244] bg-[#182131] px-3 py-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#60A5FA]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                Super Admin Console
              </p>
              <p className="truncate text-[11px] text-[#94A3B8]">
                Platform Control Plane
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#60A5FA]/15 text-[#60A5FA]"
                  : "text-[#94A3B8] hover:bg-[#182131] hover:text-[#F8FAFC]",
                collapsed && "justify-center px-2"
              )}
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </div>
              {!collapsed &&
                item.href === "/admin/applications" &&
                pendingApplicationsCount > 0 && (
                  <span className="rounded-full bg-[#60A5FA]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#60A5FA]">
                    {pendingApplicationsCount}
                  </span>
                )}
            </Link>
          );
        })}
      </nav>

      {collapsed && (
        <div className="hidden border-t border-[#263244] p-3 lg:flex lg:justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand admin sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#182131] hover:text-[#F8FAFC] cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {!collapsed && (
        <div className="border-t border-[#263244] p-3">
          <Link
            href="/overview"
            className="flex items-center justify-between rounded-lg border border-[#263244] bg-[#0B0F19] px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#60A5FA]/40 hover:text-[#F8FAFC]"
          >
            <span>Exit to Tenant App</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#0B0F19] text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[#263244] transition-[width] duration-200 lg:block",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[#263244]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-3 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#182131] hover:text-[#F8FAFC]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#263244] bg-[#111827]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#263244] bg-[#182131] text-[#94A3B8] hover:text-[#F8FAFC] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              <Link
                href="/admin"
                className="text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
              >
                Admin
              </Link>
              <ChevronRight
                className="h-3.5 w-3.5 text-[#94A3B8]/60"
                aria-hidden="true"
              />
              <span className="font-medium text-[#F8FAFC]">
                {activeItem.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Global Search */}
            <form onSubmit={handleGlobalSearch} className="hidden md:block">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search restaurants..."
                  aria-label="Search restaurants"
                  className="h-9 w-56 rounded-lg border border-[#263244] bg-[#0B0F19] pl-8 pr-3 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#60A5FA] focus:outline-none"
                />
              </div>
            </form>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Admin notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#263244] bg-[#182131] text-[#94A3B8] transition-colors hover:text-[#F8FAFC] cursor-pointer"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {pendingApplicationsCount > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-72 border-[#263244] bg-[#182131] text-[#F8FAFC]"
              >
                <DropdownMenuLabel className="text-[#94A3B8]">
                  Platform Alerts
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#263244]" />
                <div className="p-2 text-xs">
                  {pendingApplicationsCount > 0 ? (
                    <Link
                      href="/admin/applications"
                      className="block rounded-lg border border-[#263244] bg-[#111827] p-2.5 transition-colors hover:border-[#60A5FA]/40"
                    >
                      <p className="font-semibold text-[#F8FAFC]">
                        {pendingApplicationsCount} Pending Application
                        {pendingApplicationsCount === 1 ? "" : "s"}
                      </p>
                      <p className="mt-0.5 text-[#94A3B8]">
                        Review and approve waiting restaurant applications.
                      </p>
                    </Link>
                  ) : (
                    <p className="px-1 py-2 text-[#94A3B8]">
                      No pending onboarding alerts.
                    </p>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle className="border-[#263244] bg-[#182131] text-[#94A3B8] hover:bg-[#182131]/80 hover:text-[#F8FAFC]" />

            {/* Admin Profile Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Admin profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#263244] bg-[#182131] py-1 pl-1.5 pr-2.5 text-left transition-colors hover:border-[#60A5FA]/40 cursor-pointer"
                >
                  <Avatar className="h-7 w-7 border-[#263244]">
                    <AvatarFallback className="bg-[#60A5FA]/15 text-[#60A5FA]">
                      {getInitials(displayName, authContext.email)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#F8FAFC] sm:block">
                    {displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-60 border-[#263244] bg-[#182131] text-[#F8FAFC]"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="truncate text-sm font-medium text-[#F8FAFC]">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-[#94A3B8]">
                      {authContext.email}
                    </p>
                    <Badge className="mt-1 w-fit bg-[#60A5FA]/15 text-[#60A5FA]">
                      Platform Super Admin
                    </Badge>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#263244]" />
                <DropdownMenuItem
                  onSelect={() => {
                    void signOutAction();
                  }}
                  className="text-red-400 focus:bg-red-500/10 focus:text-red-400"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
