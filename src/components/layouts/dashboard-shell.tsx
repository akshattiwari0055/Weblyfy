"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  ChevronRight,
  ChevronsUpDown,
  ChefHat,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Store,
  Users,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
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
import { DASHBOARD_NAV_ITEMS, type NavItem } from "@/config/site";
import { ROLE_LABELS, ROLE_PERMISSIONS } from "@/constants/roles";
import type { AuthContext } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";
import {
  signOutAction,
  switchActiveOrganisation,
} from "@/services/auth-actions";

const ICON_MAP: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "building-2": Building2,
  store: Store,
  users: Users,
  utensils: Utensils,
  "chef-hat": ChefHat,
  receipt: Receipt,
  "shield-check": ShieldCheck,
  settings: Settings,
};

function getInitials(name: string, email: string): string {
  const source = name.trim() || email;
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getOrgStatusBadgeVariant(status?: string) {
  switch (status) {
    case "approved":
      return "success" as const;
    case "pending":
      return "warning" as const;
    case "rejected":
    case "suspended":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

interface DashboardShellProps {
  authContext: AuthContext;
  children: React.ReactNode;
}

export function DashboardShell({ authContext, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [switchingOrgId, setSwitchingOrgId] = React.useState<string | null>(
    null
  );

  const displayName =
    authContext.profile?.full_name || authContext.email.split("@")[0] || "User";
  const roleLabel = authContext.activeRole
    ? ROLE_LABELS[authContext.activeRole]
    : "Member";

  const visibleNavItems = DASHBOARD_NAV_ITEMS.filter((item) => {
    if (!item.requiredPermission) return true;
    if (authContext.isPlatformAdmin) return true;
    if (!authContext.activeRole) return false;
    return ROLE_PERMISSIONS[authContext.activeRole].includes(
      item.requiredPermission
    );
  });

  const breadcrumbLabel = React.useMemo(() => {
    if (pathname.startsWith("/onboarding")) return "Organisation Onboarding";
    if (pathname.startsWith("/pending-approval")) return "Approval Status";
    return "Overview";
  }, [pathname]);

  async function handleSwitchOrganisation(orgId: string) {
    if (orgId === authContext.activeOrganisation?.id) return;
    setSwitchingOrgId(orgId);
    const res = await switchActiveOrganisation(orgId);
    setSwitchingOrgId(null);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Switched active organisation.");
    setMobileOpen(false);
    router.refresh();
  }

  function renderSidebarContent(isMobileDrawer = false) {
    const isCollapsed = isMobileDrawer ? false : sidebarCollapsed;

    return (
      <div className="flex h-full flex-col">
        {/* Sidebar Brand Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border px-4",
            isCollapsed ? "justify-center" : "justify-between",
            isMobileDrawer && "pr-12"
          )}
        >
          <Link
            href="/overview"
            onClick={() => setMobileOpen(false)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          >
            <WeblyfyLogo collapsed={isCollapsed} size="sm" />
          </Link>
          {!isCollapsed && !isMobileDrawer && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Organisation Switcher */}
        <div className="shrink-0 border-b border-border p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg border border-border bg-background/60 p-2 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  isCollapsed && "justify-center p-2"
                )}
                aria-label="Switch organisation"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </div>
                {!isCollapsed && (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {authContext.activeOrganisation?.name ??
                          "No Organisation"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {authContext.activeOrganisation
                          ? authContext.activeOrganisation.organisation_type ===
                            "hotel"
                            ? "Hotel Group"
                            : "Restaurant"
                          : "Setup required"}
                      </p>
                    </div>
                    <ChevronsUpDown
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>Authorised Organisations</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {authContext.memberships.length === 0 ? (
                <div className="px-2.5 py-2 text-xs text-muted-foreground">
                  No organisations yet.
                </div>
              ) : (
                authContext.memberships.map((m) => {
                  const isSelected =
                    m.organisation_id === authContext.activeOrganisation?.id;
                  return (
                    <DropdownMenuItem
                      key={m.id}
                      disabled={switchingOrgId === m.organisation_id}
                      onSelect={() =>
                        handleSwitchOrganisation(m.organisation_id)
                      }
                      className="flex items-center justify-between"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-medium">
                          {m.organisation.name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {ROLE_LABELS[m.role]} · {m.organisation.status}
                        </p>
                      </div>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                      )}
                    </DropdownMenuItem>
                  );
                })
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link
                  href="/onboarding"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Register new organisation</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Dashboard navigation"
          className="flex-1 space-y-1 overflow-y-auto p-3"
        >
          {visibleNavItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              item.href === "/overview"
                ? pathname === "/overview"
                : pathname.startsWith(item.href);

            if (item.comingSoon) {
              const disabledNode = (
                <div
                  key={item.id}
                  aria-disabled="true"
                  className={cn(
                    "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-muted-foreground select-none",
                    isCollapsed && "justify-center px-2"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                    {!isCollapsed && <span>{item.label}</span>}
                  </div>
                  {!isCollapsed && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Soon
                    </span>
                  )}
                </div>
              );

              if (isCollapsed) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{disabledNode}</TooltipTrigger>
                    <TooltipContent side="right">
                      {item.label} · Coming soon
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return disabledNode;
            }

            const linkNode = (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            );

            if (isCollapsed) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }

            return linkNode;
          })}
        </nav>

        {/* Expand Sidebar Button when collapsed */}
        {isCollapsed && (
          <div className="hidden shrink-0 border-t border-border p-3 lg:flex lg:justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  aria-label="Expand sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Role Footer */}
        {!isCollapsed && (
          <div className="shrink-0 border-t border-border p-3">
            <div className="rounded-lg bg-muted/60 px-3 py-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Active Access Role
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-foreground">
                {roleLabel}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[68px]" : "w-64"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <SheetTitle className="sr-only">Dashboard Navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Switch organisations or navigate your Weblyfy workspace.
                </SheetDescription>
                {renderSidebarContent(true)}
              </SheetContent>
            </Sheet>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              <span className="hidden text-muted-foreground sm:inline">
                Weblyfy
              </span>
              <ChevronRight
                className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/60 sm:inline"
                aria-hidden="true"
              />
              {authContext.activeOrganisation && (
                <>
                  <span className="hidden max-w-[160px] truncate text-muted-foreground md:inline">
                    {authContext.activeOrganisation.name}
                  </span>
                  <ChevronRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/60 md:inline"
                    aria-hidden="true"
                  />
                </>
              )}
              <span className="truncate font-medium text-foreground">
                {breadcrumbLabel}
              </span>
            </nav>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Outlet Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="hidden md:inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <Store className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="max-w-[130px] truncate">
                    {authContext.outlets[0]?.name ?? "All Outlets (0)"}
                  </span>
                  <ChevronsUpDown
                    className="h-3 w-3 text-muted-foreground"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>Restaurant Outlets</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {authContext.outlets.length === 0 ? (
                  <div className="px-2.5 py-2 text-xs text-muted-foreground">
                    No outlets configured yet. Outlet management is coming soon.
                  </div>
                ) : (
                  authContext.outlets.map((outlet) => (
                    <DropdownMenuItem key={outlet.id} className="justify-between">
                      <span className="truncate">{outlet.name}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {outlet.status}
                      </Badge>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {authContext.activeOrganisation?.status === "pending" && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>System Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="space-y-2 p-2 text-xs">
                  {authContext.activeOrganisation ? (
                    <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          Organisation Status
                        </span>
                        <Badge
                          variant={getOrgStatusBadgeVariant(
                            authContext.activeOrganisation.status
                          )}
                        >
                          {authContext.activeOrganisation.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        {authContext.activeOrganisation.status === "pending"
                          ? "Your organisation is awaiting platform administrator approval."
                          : "Your organisation workspace is active."}
                      </p>
                    </div>
                  ) : (
                    <p className="px-1 py-2 text-muted-foreground">
                      Complete organisation onboarding to unlock workspace
                      alerts.
                    </p>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="User profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface py-1 pl-1.5 pr-2.5 text-left transition-colors hover:bg-muted/70 cursor-pointer"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback>
                      {getInitials(displayName, authContext.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:block max-w-[120px]">
                    <p className="truncate text-xs font-medium text-foreground">
                      {displayName}
                    </p>
                  </div>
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
                      {roleLabel}
                    </Badge>
                  </div>
                </DropdownMenuLabel>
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

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
