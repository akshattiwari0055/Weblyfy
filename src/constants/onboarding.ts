import type {
  OnboardingApplicationStatus,
  RestaurantBusinessType,
} from "@/types/database";

export const BUSINESS_TYPE_OPTIONS: {
  value: RestaurantBusinessType;
  label: string;
}[] = [
  { value: "independent_restaurant", label: "Independent Restaurant" },
  { value: "hotel", label: "Hotel" },
  { value: "cafe", label: "Cafe" },
  { value: "cloud_kitchen", label: "Cloud Kitchen" },
  { value: "restaurant_chain", label: "Restaurant Chain" },
  { value: "bar_lounge", label: "Bar / Lounge" },
  { value: "other", label: "Other" },
];

export const OUTLET_TYPE_OPTIONS = [
  "Dine-in Restaurant",
  "Hotel All-Day Dining",
  "Rooftop / Lounge Bar",
  "Cafe / Bakery",
  "Quick Service Counter",
  "Cloud Kitchen",
  "Takeaway & Delivery",
] as const;

export interface DocumentRequirement {
  type:
    | "business_registration"
    | "gst_certificate"
    | "fssai_licence"
    | "trade_licence"
    | "other";
  label: string;
  description: string;
  required: boolean;
}

/**
 * Configurable document requirements by country and business type.
 * Adjust here without hardcoding legal claims in UI components.
 */
export function getDocumentRequirements(
  country: string,
  businessType: RestaurantBusinessType
): DocumentRequirement[] {
  const isIndia = country.trim().toLowerCase() === "india";
  const isChainOrHotel =
    businessType === "hotel" || businessType === "restaurant_chain";

  return [
    {
      type: "business_registration",
      label: "Business Registration Certificate",
      description:
        "Incorporation certificate, partnership deed, or proprietorship registration.",
      required: isChainOrHotel,
    },
    {
      type: "fssai_licence",
      label: isIndia
        ? "FSSAI Licence / Registration"
        : "Food Safety / Health Permit",
      description: isIndia
        ? "Valid FSSAI licence or basic registration certificate."
        : "Local food safety authority permit or licence.",
      required: isIndia && businessType !== "other",
    },
    {
      type: "gst_certificate",
      label: isIndia ? "GST Certificate" : "Tax Registration Certificate",
      description:
        "Tax registration document (optional if below threshold or exempt).",
      required: false,
    },
    {
      type: "trade_licence",
      label: "Trade / Municipal Licence",
      description: "Local municipal or hospitality trade licence (optional).",
      required: false,
    },
    {
      type: "other",
      label: "Other Supporting Documents",
      description: "Any additional identity or property authorisation document.",
      required: false,
    },
  ];
}

export const ONBOARDING_STATUS_META: Record<
  OnboardingApplicationStatus,
  { label: string; description: string }
> = {
  draft: {
    label: "Draft",
    description:
      "Saved in progress. Complete all required steps and submit for review.",
  },
  submitted: {
    label: "Submitted",
    description:
      "Your application has been received and is queued for verification.",
  },
  under_review: {
    label: "Under Review",
    description:
      "A Weblyfy verification specialist is currently reviewing your details.",
  },
  more_info_required: {
    label: "More Information Required",
    description:
      "Additional details or documents were requested. Update and resubmit.",
  },
  approved: {
    label: "Approved",
    description:
      "Your organisation, owner membership, and outlets are active.",
  },
  rejected: {
    label: "Rejected",
    description:
      "Your application could not be approved at this time. Review notes below.",
  },
};
