export interface DemoSubscriptionRow {
  id: string;
  organisation: string;
  plan: "Starter" | "Growth" | "Enterprise Hotel";
  status: "Active" | "Trial" | "Expired";
  startDate: string;
  renewalDate: string;
  amountInr: number;
}

export const DEMO_SUBSCRIPTIONS: DemoSubscriptionRow[] = [
  {
    id: "sub_demo_01",
    organisation: "Malabar Hospitality Group",
    plan: "Enterprise Hotel",
    status: "Active",
    startDate: "2026-10-01",
    renewalDate: "2027-01-01",
    amountInr: 14999,
  },
  {
    id: "sub_demo_02",
    organisation: "Saffron & Stone Kitchen",
    plan: "Growth",
    status: "Active",
    startDate: "2026-11-12",
    renewalDate: "2027-01-12",
    amountInr: 4999,
  },
  {
    id: "sub_demo_03",
    organisation: "Deccan Spice Collective",
    plan: "Growth",
    status: "Trial",
    startDate: "2026-12-18",
    renewalDate: "2027-01-02",
    amountInr: 4999,
  },
  {
    id: "sub_demo_04",
    organisation: "Banyan Courtyard Bistro",
    plan: "Starter",
    status: "Expired",
    startDate: "2026-09-05",
    renewalDate: "2026-12-05",
    amountInr: 1999,
  },
];

export const DEMO_ANALYTICS_SERIES = {
  "7d": [
    { label: "Mon", restaurants: 2, orders: 410, revenueInr: 185000 },
    { label: "Tue", restaurants: 1, orders: 445, revenueInr: 204000 },
    { label: "Wed", restaurants: 3, orders: 520, revenueInr: 248000 },
    { label: "Thu", restaurants: 2, orders: 580, revenueInr: 279000 },
    { label: "Fri", restaurants: 4, orders: 760, revenueInr: 382000 },
    { label: "Sat", restaurants: 3, orders: 890, revenueInr: 456000 },
    { label: "Sun", restaurants: 2, orders: 820, revenueInr: 418000 },
  ],
  "30d": [
    { label: "Wk 1", restaurants: 6, orders: 2840, revenueInr: 1320000 },
    { label: "Wk 2", restaurants: 9, orders: 3190, revenueInr: 1490000 },
    { label: "Wk 3", restaurants: 11, orders: 3680, revenueInr: 1710000 },
    { label: "Wk 4", restaurants: 14, orders: 4210, revenueInr: 1980000 },
  ],
  "90d": [
    { label: "Oct", restaurants: 18, orders: 9400, revenueInr: 4320000 },
    { label: "Nov", restaurants: 26, orders: 11850, revenueInr: 5490000 },
    { label: "Dec", restaurants: 34, orders: 13920, revenueInr: 6500000 },
  ],
  "1y": [
    { label: "Q1", restaurants: 8, orders: 12400, revenueInr: 5400000 },
    { label: "Q2", restaurants: 16, orders: 21800, revenueInr: 9800000 },
    { label: "Q3", restaurants: 25, orders: 31200, revenueInr: 14100000 },
    { label: "Q4", restaurants: 34, orders: 35170, revenueInr: 16310000 },
  ],
} as const;
