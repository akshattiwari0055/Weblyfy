import type { Permission } from "@/constants/roles";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "building-2"
    | "store"
    | "users"
    | "utensils"
    | "chef-hat"
    | "receipt"
    | "shield-check"
    | "settings";
  requiredPermission?: Permission;
  comingSoon?: boolean;
}

export const SITE_CONFIG = {
  name: "WEBLYFY",
  productName: "Restaurant Operating System",
  tagline: "One platform. Every table. Every order.",
  description:
    "Enterprise multi-tenant operating system for restaurants, hotels, and hospitality groups.",
} as const;

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/dashboard",
    icon: "layout-dashboard",
  },
  {
    id: "outlets",
    label: "Outlets",
    href: "/dashboard/outlets",
    icon: "store",
    requiredPermission: "outlet:view",
  },
  {
    id: "tables",
    label: "Tables & Floor",
    href: "/dashboard/tables",
    icon: "utensils",
    requiredPermission: "operations:tables",
  },
  {
    id: "kitchen",
    label: "Kitchen Display",
    href: "/overview?section=kitchen",
    icon: "chef-hat",
    requiredPermission: "operations:kitchen",
    comingSoon: true,
  },
  {
    id: "pos",
    label: "POS & Billing",
    href: "/overview?section=pos",
    icon: "receipt",
    requiredPermission: "operations:pos",
    comingSoon: true,
  },
  {
    id: "team",
    label: "Team & Roles",
    href: "/dashboard/business",
    icon: "users",
    requiredPermission: "membership:manage",
  },
  {
    id: "platform",
    label: "Platform Admin",
    href: "/admin",
    icon: "shield-check",
    requiredPermission: "platform:admin",
  },
  {
    id: "settings",
    label: "Organisation",
    href: "/dashboard/business",
    icon: "settings",
    requiredPermission: "organisation:manage",
  },
];
