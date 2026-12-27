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
    href: "/overview",
    icon: "layout-dashboard",
  },
  {
    id: "outlets",
    label: "Outlets",
    href: "/overview?section=outlets",
    icon: "store",
    requiredPermission: "outlet:view",
    comingSoon: true,
  },
  {
    id: "tables",
    label: "Tables & Floor",
    href: "/overview?section=tables",
    icon: "utensils",
    requiredPermission: "operations:tables",
    comingSoon: true,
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
    href: "/overview?section=team",
    icon: "users",
    requiredPermission: "membership:manage",
    comingSoon: true,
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
    href: "/overview?section=settings",
    icon: "settings",
    requiredPermission: "organisation:manage",
    comingSoon: true,
  },
];
