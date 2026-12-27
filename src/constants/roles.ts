import type { OrganisationRole, PlatformRole } from "@/types/database";

export type Permission =
  | "platform:admin"
  | "organisation:manage"
  | "organisation:view"
  | "outlet:manage"
  | "outlet:view"
  | "membership:manage"
  | "operations:pos"
  | "operations:kitchen"
  | "operations:tables"
  | "customer:orders";

export const ROLE_LABELS: Record<PlatformRole, string> = {
  platform_super_admin: "Platform Super Admin",
  hotel_owner: "Hotel Owner",
  restaurant_owner: "Restaurant Owner",
  restaurant_manager: "Restaurant Manager",
  kitchen_staff: "Kitchen Staff",
  waiter: "Waiter",
  cashier: "Cashier",
  customer: "Customer",
};

export const ROLE_PERMISSIONS: Record<PlatformRole, readonly Permission[]> = {
  platform_super_admin: [
    "platform:admin",
    "organisation:manage",
    "organisation:view",
    "outlet:manage",
    "outlet:view",
    "membership:manage",
    "operations:pos",
    "operations:kitchen",
    "operations:tables",
    "customer:orders",
  ],
  hotel_owner: [
    "organisation:manage",
    "organisation:view",
    "outlet:manage",
    "outlet:view",
    "membership:manage",
    "operations:pos",
    "operations:kitchen",
    "operations:tables",
  ],
  restaurant_owner: [
    "organisation:manage",
    "organisation:view",
    "outlet:manage",
    "outlet:view",
    "membership:manage",
    "operations:pos",
    "operations:kitchen",
    "operations:tables",
  ],
  restaurant_manager: [
    "organisation:view",
    "outlet:manage",
    "outlet:view",
    "membership:manage",
    "operations:pos",
    "operations:kitchen",
    "operations:tables",
  ],
  kitchen_staff: ["organisation:view", "outlet:view", "operations:kitchen"],
  waiter: ["organisation:view", "outlet:view", "operations:tables"],
  cashier: ["organisation:view", "outlet:view", "operations:pos"],
  customer: ["customer:orders"],
};

export const OWNER_ROLES: readonly OrganisationRole[] = [
  "hotel_owner",
  "restaurant_owner",
];

export const MANAGEMENT_ROLES: readonly OrganisationRole[] = [
  "hotel_owner",
  "restaurant_owner",
  "restaurant_manager",
];
