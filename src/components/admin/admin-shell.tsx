"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

function AdminHeaderSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = pathname.startsWith("/admin/restaurants")
    ? searchParams.get("q") ?? ""
    : "";
  const [draft, setDraft] = React.useState<{
    source: string;
    value: string;
  } | null>(null);

  const searchQuery = draft && draft.source === urlQuery ? draft.value : urlQuery;

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setDraft(null);
      if (pathname.startsWith("/admin/restaurants")) {
        router.push("/admin/restaurants");
      }
      return;
    }
    router.push(`/admin/restaurants?q=${encodeURIComponent(q)}`);
  }

  return (
    <form onSubmit={handleGlobalSearch} className="hidden md:block">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) =>
            setDraft({ source: urlQuery, value: e.target.value })
          }
          placeholder="Search restaurants..."
          aria-label="Search restaurants"
          className="h-9 w-56 rounded-lg border border-input bg-background pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/30 lg:w-64"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setDraft({ source: urlQuery, value: "" });
              if (pathname.startsWith("/admin/restaurants")) {
                router.push("/admin/restaurants");
              }
            }}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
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
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const displayName =
    authContext.profile?.full_name || authContext.email.split("@")[0] || "Admin";

  const activeItem =
    ADMIN_NAV_ITEMS.find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname.startsWith(item.href)
    ) ?? ADMIN_NAV_ITEMS[0];

  function renderSidebarBody(isMobileDrawer = false) {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex h-full flex-col bg-surface text-foreground">
        {/* Brand */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border px-4",
            isCollapsed ? "justify-center" : "justify-between",
            isMobileDrawer && "pr-12"
          )}
        >
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <WeblyfyLogo collapsed={isCollapsed} size="sm" />
          </Link>
          {!isCollapsed && !isMobileDrawer && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse admin sidebar"
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Super Admin Badge */}
        {!isCollapsed && (
          <div className="shrink-0 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/50 px-3 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  Super Admin Console
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  Platform Control Plane
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-1 overflow-y-auto p-3"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            const linkNode = (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!isCollapsed && <span>{item.label}</span>}
                </div>
                {!isCollapsed &&
                  item.href === "/admin/applications" &&
                  pendingApplicationsCount > 0 && (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent tabular-nums">
                      {pendingApplicationsCount}
                    </span>
                  )}
              </Link>
            );

            if (isCollapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent side="right" className="flex items-center gap-2">
                    <span>{item.label}</span>
                    {item.href === "/admin/applications" &&
                      pendingApplicationsCount > 0 && (
                        <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                          {pendingApplicationsCount}
                        </Badge>
                      )}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkNode;
          })}
        </nav>

        {isCollapsed && (
          <div className="hidden shrink-0 border-t border-border p-3 lg:flex lg:justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="Expand admin sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          </div>
        )}

        <div className="shrink-0 border-t border-border p-3">
          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/overview"
                  aria-label="Exit to Tenant App"
                  className="flex h-9 w-full items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">Exit to Tenant App</TooltipContent>
            </Tooltip>
          ) : (
            <Link
              href="/overview"
              className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
            >
              <span>Exit to Tenant App</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-border transition-[width] duration-200 lg:block",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open admin menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Navigate the Weblyfy Super Admin control plane.
                </SheetDescription>
                {renderSidebarBody(true)}
              </SheetContent>
            </Sheet>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              <Link
                href="/admin"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Admin
              </Link>
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
              <span className="truncate font-medium text-foreground">
                {activeItem.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Global Search (synced with ?q= on /admin/restaurants) */}
            <React.Suspense
              fallback={
                <div className="hidden h-9 w-56 rounded-lg border border-border bg-muted/50 md:block lg:w-64" />
              }
            >
              <AdminHeaderSearch />
            </React.Suspense>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Admin notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {pendingApplicationsCount > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>Platform Alerts</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="p-2 text-xs">
                  {pendingApplicationsCount > 0 ? (
                    <Link
                      href="/admin/applications"
                      className="block rounded-lg border border-border bg-muted/40 p-2.5 transition-colors hover:border-accent/40"
                    >
                      <p className="font-semibold text-foreground tabular-nums">
                        {pendingApplicationsCount} Pending Application
                        {pendingApplicationsCount === 1 ? "" : "s"}
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        Review and approve waiting restaurant applications.
                      </p>
                    </Link>
                  ) : (
                    <p className="px-1 py-2 text-muted-foreground">
                      No pending onboarding alerts.
                    </p>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Admin Profile Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Admin profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface py-1 pl-1.5 pr-2.5 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback>
                      {getInitials(displayName, authContext.email)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[120px] truncate text-xs font-medium text-foreground sm:block">
                    {displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {authContext.email}
                    </p>
                    <Badge variant="default" className="mt-1 w-fit">
                      Platform Super Admin
                    </Badge>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/overview">Exit to Tenant App</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    void signOutAction();
                  }}
                  className="text-destructive focus:text-destructive"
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
