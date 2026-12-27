"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  Boxes,
  BrainCircuit,
  Building2,
  Check,
  ChefHat,
  ChevronsUpDown,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  Store,
  Users,
  UtensilsCrossed,
  X,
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
import { ROLE_LABELS } from "@/constants/roles";
import type { AuthContext } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";
import {
  signOutAction,
  switchActiveOrganisation,
} from "@/services/auth-actions";
import { switchActiveOutletAction } from "@/services/owner-actions";
import { GuideLauncher, GuideProvider } from "@/components/guide/guide-provider";

const OWNER_NAV = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, tour: "pro-overview" },
  { label: "My Business", href: "/dashboard/business", icon: Building2 },
  { label: "Outlets", href: "/dashboard/outlets", icon: Store, tour: "pro-outlets" },
  { label: "Tables & Floor", href: "/dashboard/tables", icon: LayoutGrid, tour: "pro-tables" },
  { label: "Live Floor", href: "/dashboard/floor", icon: LayoutGrid },
  { label: "Menus", href: "/dashboard/menu", icon: UtensilsCrossed, tour: "pro-menus" },
  { label: "Kitchen Display", href: "/kitchen", icon: ChefHat, tour: "pro-kitchen" },
  { label: "POS Terminal", href: "/pos", icon: Store, tour: "pro-pos" },
  { label: "Billing & GST", href: "/dashboard/billing", icon: Receipt },
  { label: "Inventory", href: "/dashboard/inventory", icon: Boxes, tour: "pro-inventory" },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, tour: "pro-analytics" },
  { label: "AI Insights", href: "/dashboard/ai-insights", icon: BrainCircuit },
  { label: "Customers", href: "/dashboard/customers", icon: Users, tour: "pro-customers" },
  { label: "Loyalty", href: "/dashboard/loyalty", icon: Award },
  { label: "Feedback", href: "/dashboard/feedback", icon: MessageSquare },
  { label: "Marketing", href: "/dashboard/marketing", icon: Megaphone },
  { label: "Staff & Shifts", href: "/dashboard/staff", icon: Users, tour: "pro-staff" },
  { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
  { label: "Subscription", href: "/dashboard/subscription", icon: CreditCard },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

function getInitials(name: string, email: string): string {
  const src = name.trim() || email;
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

interface OwnerShellProps {
  authContext: AuthContext;
  children: React.ReactNode;
}

export function OwnerShell({ authContext, children }: OwnerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const displayName =
    authContext.profile?.full_name || authContext.email.split("@")[0] || "Owner";
  const roleLabel = authContext.activeRole
    ? ROLE_LABELS[authContext.activeRole]
    : "Owner";

  async function handleSwitchOrg(orgId: string) {
    if (orgId === authContext.activeOrganisation?.id) return;
    const res = await switchActiveOrganisation(orgId);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Switched active organisation.");
    router.refresh();
  }

  async function handleSwitchOutlet(outletId: string) {
    if (outletId === authContext.activeOutlet?.id) return;
    const res = await switchActiveOutletAction(outletId);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Switched active outlet.");
    router.refresh();
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(
      `/dashboard/outlets?q=${encodeURIComponent(searchQuery.trim())}`
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface text-foreground">
      <div
        className={cn(
          "flex h-16 items-center border-b border-border px-4",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link href="/dashboard">
          <WeblyfyLogo collapsed={collapsed} size="sm" />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Organisation Switcher */}
      <div className="border-b border-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg border border-border bg-[#F8FAFC] dark:bg-muted p-2 text-left transition-colors hover:bg-muted cursor-pointer",
                collapsed && "justify-center"
              )}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#E62E4D]/10 text-[#E62E4D]">
                <Building2 className="h-4 w-4" />
              </div>
              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {authContext.activeOrganisation?.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {authContext.activeOrganisation?.organisation_type ===
                      "hotel"
                        ? "Hotel Group"
                        : "Restaurant"}
                    </p>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>Your Organisations</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {authContext.memberships.map((m) => (
              <DropdownMenuItem
                key={m.id}
                onSelect={() => void handleSwitchOrg(m.organisation_id)}
                className="flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-medium">
                    {m.organisation.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {ROLE_LABELS[m.role]}
                  </p>
                </div>
                {m.organisation_id === authContext.activeOrganisation?.id && (
                  <Check className="h-4 w-4 text-[#E62E4D]" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Navigation */}
      <nav aria-label="Owner navigation" className="flex-1 space-y-1 p-3">
        {OWNER_NAV.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={item.tour}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#E62E4D]/10 text-[#E62E4D]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {collapsed && (
        <div className="hidden border-t border-border p-3 lg:flex lg:justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );

  const org = authContext.activeOrganisation;

  return (
    <GuideProvider
      businessId={org?.id ?? ""}
      businessName={org?.name ?? "Restaurant"}
      businessMode="pro"
      businessType={org?.business_type ?? "restaurant"}
      interactionMode={org?.interaction_mode ?? "ordering"}
    >
    <div className="flex min-h-screen w-full bg-[#F8FAFC] text-[#111827] dark:bg-background dark:text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[#E5E7EB] dark:border-border transition-[width] duration-200 lg:block",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur-xs dark:border-border dark:bg-surface/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Outlet Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-[#F8FAFC] dark:bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  <Store className="h-3.5 w-3.5 text-[#E62E4D]" />
                  <span className="max-w-[140px] truncate">
                    {authContext.activeOutlet?.name ?? "No Outlets"}
                  </span>
                  <ChevronsUpDown className="h-3 w-3 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60">
                <DropdownMenuLabel>Select Active Outlet</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {authContext.outlets.length === 0 ? (
                  <div className="px-2.5 py-2 text-xs text-muted-foreground">
                    No outlets yet.
                  </div>
                ) : (
                  authContext.outlets.map((o) => (
                    <DropdownMenuItem
                      key={o.id}
                      onSelect={() => void handleSwitchOutlet(o.id)}
                      className="flex items-center justify-between"
                    >
                      <span className="truncate">{o.name}</span>
                      {o.id === authContext.activeOutlet?.id && (
                        <Check className="h-4 w-4 text-[#E62E4D]" />
                      )}
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-2.5">
            <GuideLauncher className="h-9 text-xs" />
            <form onSubmit={handleSearch} className="hidden md:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search outlets..."
                  className="h-9 w-52 rounded-lg border border-border bg-[#F8FAFC] dark:bg-muted pl-8 pr-3 text-xs focus:border-[#E62E4D] focus:outline-none"
                />
              </div>
            </form>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Workspace Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="p-2 text-xs text-muted-foreground">
                  {authContext.activeOrganisation?.name} is approved and active.
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface py-1 pl-1.5 pr-2.5 cursor-pointer"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-[#E62E4D]/10 text-[#E62E4D]">
                      {getInitials(displayName, authContext.email)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[110px] truncate text-xs font-medium sm:block">
                    {displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium">{displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {authContext.email}
                  </p>
                  <Badge className="mt-1 bg-[#E62E4D]/10 text-[#E62E4D]">
                    {roleLabel}
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => void signOutAction()}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
    </GuideProvider>
  );
}
