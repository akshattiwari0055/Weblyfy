export type TableShapeValue = "square" | "rectangle" | "circle" | "long_table";

export type TableStatusValue =
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

export const TABLE_SHAPE_OPTIONS: {
  value: TableShapeValue;
  label: string;
  defaultWidth: number;
  defaultHeight: number;
}[] = [
  { value: "square", label: "Square", defaultWidth: 88, defaultHeight: 88 },
  { value: "rectangle", label: "Rectangle", defaultWidth: 128, defaultHeight: 84 },
  { value: "circle", label: "Circle", defaultWidth: 90, defaultHeight: 90 },
  {
    value: "long_table",
    label: "Long Table",
    defaultWidth: 176,
    defaultHeight: 80,
  },
];

export const TABLE_STATUS_META: Record<
  TableStatusValue,
  {
    label: string;
    dotClass: string;
    badgeVariant: "success" | "destructive" | "warning" | "default" | "secondary";
    cardBorder: string;
  }
> = {
  available: {
    label: "Available",
    dotClass: "bg-emerald-500",
    badgeVariant: "success",
    cardBorder: "border-emerald-500/40",
  },
  occupied: {
    label: "Occupied",
    dotClass: "bg-rose-500",
    badgeVariant: "destructive",
    cardBorder: "border-rose-500/40",
  },
  reserved: {
    label: "Reserved",
    dotClass: "bg-amber-500",
    badgeVariant: "warning",
    cardBorder: "border-amber-500/40",
  },
  cleaning: {
    label: "Cleaning",
    dotClass: "bg-sky-500",
    badgeVariant: "default",
    cardBorder: "border-sky-500/40",
  },
  out_of_service: {
    label: "Out of Service",
    dotClass: "bg-slate-400",
    badgeVariant: "secondary",
    cardBorder: "border-slate-400/40",
  },
};

export interface DiningSectionRecord {
  id: string;
  organisation_id: string;
  outlet_id: string;
  name: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RestaurantTableRecord {
  id: string;
  organisation_id: string;
  outlet_id: string;
  section_id: string;
  table_number: string;
  capacity: number;
  shape: TableShapeValue;
  status: TableStatusValue;
  is_active: boolean;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface TableQrTokenRecord {
  id: string;
  organisation_id: string;
  outlet_id: string;
  table_id: string;
  token: string;
  is_active: boolean;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FloorLayoutRecord {
  id: string;
  outlet_id: string;
  canvas_width: number;
  canvas_height: number;
  grid_size: number;
  updated_at: string;
}
