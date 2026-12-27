import type { OrderStatus, ServiceRequestType } from "@/constants/ordering";
import type { TableShapeValue, TableStatusValue } from "@/constants/tables";

export type ServiceRequestStatusValue =
  | "pending"
  | "acknowledged"
  | "in_progress"
  | "completed"
  | "resolved"
  | "dismissed"
  | "cancelled";

export type DerivedTableDisplayState =
  | "available"
  | "occupied"
  | "reserved"
  | "bill_requested"
  | "cleaning"
  | "out_of_service";

export const DERIVED_TABLE_META: Record<
  DerivedTableDisplayState,
  { label: string; badgeClass: string; dotClass: string; cardBorder: string }
> = {
  available: {
    label: "Available",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    dotClass: "bg-emerald-500",
    cardBorder: "border-emerald-200/80 dark:border-emerald-900/60",
  },
  occupied: {
    label: "Occupied",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
    dotClass: "bg-sky-500",
    cardBorder: "border-sky-200 dark:border-sky-800",
  },
  reserved: {
    label: "Reserved",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    dotClass: "bg-amber-500",
    cardBorder: "border-amber-200 dark:border-amber-800",
  },
  bill_requested: {
    label: "Bill Requested",
    badgeClass:
      "bg-rose-50 text-[#E62E4D] border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
    dotClass: "bg-[#E62E4D]",
    cardBorder: "border-[#E62E4D]/60 ring-1 ring-[#E62E4D]/25",
  },
  cleaning: {
    label: "Cleaning",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800",
    dotClass: "bg-violet-500",
    cardBorder: "border-violet-200 dark:border-violet-800",
  },
  out_of_service: {
    label: "Out of Service",
    badgeClass:
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dotClass: "bg-slate-400",
    cardBorder: "border-slate-200 dark:border-slate-700 opacity-75",
  },
};

export interface FloorSectionItem {
  id: string;
  name: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

export interface FloorServiceRequestRow {
  id: string;
  table_id: string;
  table_number: string;
  outlet_id: string;
  outlet_name: string;
  request_type: ServiceRequestType;
  status: ServiceRequestStatusValue;
  priority: "normal" | "high" | "urgent";
  notes: string | null;
  assigned_waiter_id: string | null;
  assigned_waiter_name: string | null;
  created_at: string;
  acknowledged_at: string | null;
  in_progress_at: string | null;
  completed_at: string | null;
  dismissed_at: string | null;
  dismiss_reason: string | null;
}

export interface FloorOrderRow {
  id: string;
  order_number: string;
  table_id: string;
  table_number: string;
  status: OrderStatus;
  total_amount: number;
  currency: string;
  customer_name: string | null;
  special_instructions: string | null;
  created_at: string;
  ready_at: string | null;
  served_at: string | null;
  items: Array<{
    id: string;
    item_name: string;
    variant_name: string | null;
    quantity: number;
    special_instructions: string | null;
    kitchen_status: "pending" | "preparing" | "ready";
    modifiers: Array<{ group_name: string; option_name: string }>;
  }>;
}

export interface FloorTableCardData {
  id: string;
  section_id: string;
  section_name: string;
  table_number: string;
  capacity: number;
  shape: TableShapeValue;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation: number;
  raw_status: TableStatusValue;
  display_state: DerivedTableDisplayState;
  active_session_id: string | null;
  session_started_at: string | null;
  assigned_waiter_id: string | null;
  assigned_waiter_name: string | null;
  latest_order_status: OrderStatus | null;
  active_order_total: number;
  currency: string;
  pending_request_count: number;
  has_ready_order: boolean;
}

export interface WaiterStaffMember {
  user_id: string;
  full_name: string;
  role: string;
  assigned_table_count: number;
  active_request_count: number;
  completed_request_count: number;
  avg_handling_minutes: number | null;
}

export interface FloorActivityRow {
  id: string;
  table_id: string | null;
  table_number: string | null;
  actor_name: string | null;
  activity_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export function deriveTableDisplayState(params: {
  rawStatus: TableStatusValue;
  hasActiveSession: boolean;
  hasActiveOrder: boolean;
  hasBillRequested: boolean;
}): DerivedTableDisplayState {
  if (params.rawStatus === "out_of_service") return "out_of_service";
  if (params.rawStatus === "cleaning") return "cleaning";
  if (params.hasBillRequested) return "bill_requested";
  if (
    params.rawStatus === "occupied" ||
    params.hasActiveSession ||
    params.hasActiveOrder
  ) {
    return "occupied";
  }
  if (params.rawStatus === "reserved") return "reserved";
  return "available";
}

export function formatRequestTypeLabel(type: ServiceRequestType): string {
  switch (type) {
    case "call_waiter":
      return "Call Waiter";
    case "request_water":
      return "Request Water";
    case "request_bill":
      return "Request Bill";
    case "assistance":
      return "Assistance";
    default:
      return type;
  }
}
