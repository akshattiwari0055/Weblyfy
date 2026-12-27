export type PaymentMethod =
  | "cash"
  | "upi"
  | "card"
  | "bank_transfer"
  | "gateway"
  | "other";

export type GstMode = "cgst_sgst" | "igst" | "exempt";

export const PAYMENT_METHOD_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
}> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "gateway", label: "Razorpay / Gateway" },
  { value: "other", label: "Other" },
];

export interface InvoiceRecord {
  id: string;
  organisation_id: string;
  outlet_id: string;
  order_id: string;
  public_token: string;
  invoice_number: string;
  invoice_status:
    | "draft"
    | "issued"
    | "partially_paid"
    | "paid"
    | "refunded"
    | "void";
  subtotal: number;
  discount_total: number;
  taxable_total: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  service_charge: number;
  grand_total: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  customer_snapshot: { name?: string | null; phone?: string | null };
  outlet_snapshot: {
    organisation_name?: string;
    legal_name?: string;
    outlet_name?: string;
    address?: string | null;
    state?: string | null;
    gstin?: string | null;
    phone?: string | null;
  };
  tax_snapshot: {
    gst_mode?: GstMode;
    tax_inclusive?: boolean;
    tax_label?: string;
    tax_percentage?: number;
    service_charge_percentage?: number;
  };
  discount_snapshot: { id?: string; name?: string; amount?: number } | null;
  issued_at: string;
  items?: Array<{
    id: string;
    item_snapshot: { name?: string; variant?: string | null };
    quantity: number;
    unit_price: number;
    total_amount: number;
  }>;
}

export interface PaymentRecord {
  id: string;
  invoice_id: string;
  invoice_number?: string;
  payment_method: PaymentMethod;
  amount: number;
  currency: string;
  payment_status: "pending" | "completed" | "failed" | "refunded";
  provider: "manual" | "razorpay";
  provider_order_id: string | null;
  provider_payment_id: string | null;
  split_label: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface RefundRecord {
  id: string;
  payment_id: string;
  invoice_id: string;
  invoice_number?: string;
  amount: number;
  reason: string;
  refund_status:
    | "requested"
    | "approved"
    | "processing"
    | "completed"
    | "rejected"
    | "failed";
  created_at: string;
  completed_at: string | null;
}

export interface DiscountRuleRecord {
  id: string;
  outlet_id: string | null;
  name: string;
  coupon_code: string | null;
  discount_type: "percentage" | "fixed";
  scope: "order" | "item" | "category";
  discount_value: number;
  minimum_order_amount: number;
  maximum_discount: number | null;
  usage_limit: number | null;
  usage_count: number;
  status: "active" | "inactive";
}

export interface CashRegisterSessionRecord {
  id: string;
  outlet_id: string;
  opening_balance: number;
  closing_balance: number | null;
  expected_balance: number | null;
  difference: number | null;
  status: "open" | "closed";
  opened_at: string;
  closed_at: string | null;
}

export interface CashMovementRecord {
  id: string;
  register_session_id: string;
  movement_type: "cash_sale" | "cash_in" | "cash_out" | "cash_refund";
  amount: number;
  reason: string;
  created_at: string;
}

export interface BillingSettingsRecord {
  outlet_id: string;
  default_currency: string;
  tax_label: string;
  tax_percentage: number;
  tax_inclusive: boolean;
  gst_mode: GstMode;
  gstin: string | null;
  legal_billing_name: string | null;
  billing_state: string | null;
  billing_address: string | null;
  invoice_prefix: string;
  invoice_sequence: number;
  service_charge_enabled: boolean;
  service_charge_percentage: number;
}

export interface PublicBillPayload {
  public_token: string;
  invoice_number: string;
  invoice_status: string;
  subtotal: number;
  discount_total: number;
  taxable_total: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  service_charge: number;
  grand_total: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  outlet_snapshot: InvoiceRecord["outlet_snapshot"];
  tax_snapshot: InvoiceRecord["tax_snapshot"];
  issued_at: string;
  items: Array<{
    name: string;
    variant: string | null;
    quantity: number;
    unit_price: number;
    total_amount: number;
  }>;
  payments: Array<{
    method: string;
    amount: number;
    status: string;
    paid_at: string;
  }>;
}
