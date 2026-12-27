export type BusinessMode = "lite" | "pro";

export type LiteBusinessType =
  | "cafe"
  | "bakery"
  | "grocery"
  | "juice_shop"
  | "food_stall"
  | "home_kitchen"
  | "salon"
  | "repair_shop"
  | "clothing_store"
  | "local_services"
  | "other";

export type AllBusinessType = LiteBusinessType | "restaurant" | "hotel";

export type InteractionMode = "ordering" | "booking" | "both" | "enquiry";

export const LITE_BUSINESS_TYPES: Array<{
  value: LiteBusinessType;
  label: string;
  subtitle: string;
  defaultInteraction: InteractionMode;
}> = [
  { value: "cafe", label: "Café", subtitle: "Coffee, snacks & quick bites", defaultInteraction: "ordering" },
  { value: "bakery", label: "Bakery", subtitle: "Cakes, breads & pastries", defaultInteraction: "ordering" },
  { value: "grocery", label: "Grocery Store", subtitle: "Daily essentials & provisions", defaultInteraction: "ordering" },
  { value: "juice_shop", label: "Juice Shop", subtitle: "Fresh juices, shakes & bowls", defaultInteraction: "ordering" },
  { value: "food_stall", label: "Food Stall", subtitle: "Street food & takeaway counter", defaultInteraction: "ordering" },
  { value: "home_kitchen", label: "Home Kitchen", subtitle: "Tiffin, homemade meals & catering", defaultInteraction: "ordering" },
  { value: "salon", label: "Salon", subtitle: "Hair, grooming & beauty services", defaultInteraction: "ordering" },
  { value: "repair_shop", label: "Repair Shop", subtitle: "Electronics, bike & appliance service", defaultInteraction: "ordering" },
  { value: "clothing_store", label: "Clothing Store", subtitle: "Apparel, tailoring & boutique", defaultInteraction: "ordering" },
  { value: "local_services", label: "Local Services", subtitle: "Fitness, tutoring, clinic & home care", defaultInteraction: "ordering" },
  { value: "other", label: "Other", subtitle: "Any small shop or local business", defaultInteraction: "ordering" },
];

export const INTERACTION_MODE_OPTIONS: Array<{
  value: InteractionMode;
  label: string;
  description: string;
}> = [
  {
    value: "ordering",
    label: "Customers order products",
    description: "Display items with prices so customers can browse and place orders.",
  },
  {
    value: "enquiry",
    label: "Customers send enquiries",
    description: "Showcase your business and receive direct customer enquiries.",
  },
];

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export interface LiteBusinessHourInput {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export const DEFAULT_LITE_HOURS: LiteBusinessHourInput[] = [1, 2, 3, 4, 5, 6, 0].map(
  (dayOfWeek) => ({
    dayOfWeek,
    isOpen: dayOfWeek !== 0,
    openTime: "09:00",
    closeTime: "21:00",
  })
);

export function getLiteEnabledModules(
  interactionMode: InteractionMode
): Record<string, boolean> {
  return {
    catalogue: true,
    ordering: interactionMode === "ordering" || interactionMode === "both",
    bookings: interactionMode === "booking" || interactionMode === "both",
    enquiries: interactionMode === "enquiry" || interactionMode === "both",
    qr_storefront: true,
  };
}
