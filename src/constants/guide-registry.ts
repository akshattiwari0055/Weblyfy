export type GuideTriggerType =
  | "manual"
  | "click_target"
  | "route_change"
  | "form_submitted"
  | "database_record_created"
  | "setting_updated"
  | "publication_completed"
  | "payment_verified";

export interface GuideStep {
  id: string;
  target: string; // matches [data-tour="<target>"]
  route?: string; // optional route to navigate to
  title: string;
  description: string;
  actionHint?: string;
  trigger: GuideTriggerType;
  interactive?: boolean; // keeps target clickable while spotlighted
  shape?: "circle" | "rounded" | "auto";
  placement?: "top" | "bottom" | "left" | "right" | "auto";
}

export interface GuideDefinition {
  id: string;
  title: string;
  subtitle: string;
  mode: "lite" | "pro" | "any";
  steps: GuideStep[];
}

export function dispatchGuideAction(trigger: GuideTriggerType, stepId?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("weblyfy-guide-action", { detail: { trigger, stepId } })
  );
}

export function getPersonalizedLiteGuide(params: {
  businessType: string;
  interactionMode: string;
}): GuideDefinition {
  const isSalon = params.businessType === "salon";
  const isGrocery = params.businessType === "grocery";
  const isRepair = params.businessType === "repair_shop";
  const showOrdering =
    params.interactionMode === "ordering" || params.interactionMode === "both";
  const showBooking =
    params.interactionMode === "booking" || params.interactionMode === "both";

  const itemNoun = isSalon
    ? "service"
    : isRepair
      ? "repair service"
      : "product";

  const steps: GuideStep[] = [
    {
      id: "lite-welcome-overview",
      target: "dashboard-overview",
      route: "/dashboard/lite",
      title: "Your business control centre",
      description:
        "See today's new requests, active items, and daily progress at a glance.",
      trigger: "manual",
      placement: "bottom",
    },
    {
      id: "lite-availability",
      target: "availability-controls",
      route: "/dashboard/lite",
      title: "Open, pause, or resume anytime",
      description:
        "Instantly pause incoming orders or bookings if you're busy or closed for the day.",
      trigger: "manual",
      interactive: true,
      placement: "bottom",
    },
    {
      id: "lite-open-catalogue",
      target: "sidebar-products",
      route: "/dashboard/lite",
      title: `Open your ${itemNoun} catalogue`,
      description: isGrocery
        ? "Manage your daily essentials, prices, and stock availability here."
        : `Click ${isSalon ? "Products" : "Products"} to add your first ${itemNoun}.`,
      actionHint: "Click to open Catalogue",
      trigger: "click_target",
      interactive: true,
      placement: "right",
    },
    {
      id: "lite-add-product",
      target: "add-product",
      route: "/dashboard/business-page/catalogue",
      title: `Add your first ${itemNoun}`,
      description: `Enter the ${itemNoun} name, price, and description, then save it to go live.`,
      actionHint: `Save a ${itemNoun} to continue`,
      trigger: "database_record_created",
      interactive: true,
      placement: "bottom",
    },
    {
      id: "lite-business-profile",
      target: "business-profile",
      route: "/dashboard/business-page/appearance",
      title: "Customise your digital business card",
      description:
        "Upload your logo, cover photo, and choose your brand accent colour. Changes publish to your storefront.",
      actionHint: "Save appearance or click Next",
      trigger: "publication_completed",
      interactive: true,
      placement: "bottom",
    },
    {
      id: "lite-qr-code",
      target: "business-qr",
      route: "/dashboard/business-page/qr",
      title: "Generate & print your shop QR code",
      description:
        "Download or print your counter poster so customers can scan and visit your storefront instantly.",
      trigger: "manual",
      interactive: true,
      placement: "bottom",
    },
    {
      id: "lite-public-page",
      target: "public-business-page",
      route: "/dashboard/lite",
      title: "Preview your live storefront",
      description:
        "Open your public /b/ business link to see exactly what customers experience.",
      trigger: "manual",
      interactive: true,
      placement: "top",
    },
  ];

  if (showOrdering) {
    steps.push({
      id: "lite-orders",
      target: "dashboard-orders",
      route: "/dashboard/lite",
      title: "Manage customer orders",
      description:
        "Accept, prepare, mark ready, and complete pickup or delivery orders with one tap.",
      trigger: "manual",
      interactive: true,
      placement: "right",
    });
  }

  if (showBooking) {
    steps.push({
      id: "lite-bookings",
      target: "bookings",
      route: "/dashboard/lite",
      title: "Manage appointment bookings",
      description:
        "Confirm slots, mark arrivals, reschedule, and configure holidays or break times.",
      trigger: "manual",
      interactive: true,
      placement: "right",
    });
  }

  steps.push(
    {
      id: "lite-notifications",
      target: "notifications",
      route: "/dashboard/lite",
      title: "Live alerts & notifications",
      description:
        "Review incoming order/booking alerts and enable sound or browser notifications.",
      trigger: "manual",
      interactive: true,
      placement: "right",
    },
    {
      id: "lite-settings",
      target: "settings",
      route: "/dashboard/lite",
      title: "Business settings & hours",
      description:
        "Fine-tune opening hours, delivery areas, payment methods, and account preferences.",
      trigger: "manual",
      interactive: true,
      placement: "right",
    }
  );

  return {
    id: "lite-full",
    title: "Weblyfy Lite Setup Tour",
    subtitle: "Get your digital business card, catalogue, and QR live in minutes.",
    mode: "lite",
    steps,
  };
}

export function getPersonalizedProGuide(params: {
  enabledFeatures?: Record<string, boolean>;
}): GuideDefinition {
  const f = params.enabledFeatures ?? {};
  const steps: GuideStep[] = [
    {
      id: "pro-overview",
      target: "pro-overview",
      route: "/dashboard",
      title: "Restaurant command centre",
      description:
        "Monitor live sales, active tables, kitchen queues, and outlet performance.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-outlets",
      target: "pro-outlets",
      route: "/dashboard",
      title: "Outlets & business configuration",
      description:
        "Manage one or multiple outlets, tax settings, and operating hours.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-menus",
      target: "pro-menus",
      route: "/dashboard",
      title: "Menu & variant management",
      description:
        "Create menus, categories, sizes, add-ons, and outlet-specific pricing.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-tables",
      target: "pro-tables",
      route: "/dashboard",
      title: "Tables & QR ordering",
      description:
        "Design your floor plan and print unique QR codes for every table.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-kitchen",
      target: "pro-kitchen",
      route: "/dashboard",
      title: "Live Kitchen Display System",
      description:
        "Route orders to kitchen stations and track preparation timers in real time.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-pos",
      target: "pro-pos",
      route: "/dashboard",
      title: "POS & GST billing",
      description:
        "Process dine-in, takeaway, and delivery bills with split payments and Razorpay.",
      trigger: "manual",
      placement: "right",
    },
    {
      id: "pro-staff",
      target: "pro-staff",
      route: "/dashboard",
      title: "Staff & role permissions",
      description:
        "Invite managers, waiters, kitchen staff, and cashiers with shift & attendance tracking.",
      trigger: "manual",
      placement: "right",
    },
  ];

  if (f.can_manage_inventory !== false) {
    steps.push({
      id: "pro-inventory",
      target: "pro-inventory",
      route: "/dashboard",
      title: "Inventory & recipe costing",
      description:
        "Track ingredient stock, suppliers, purchase orders, and automatic recipe deductions.",
      trigger: "manual",
      placement: "right",
    });
  }

  if (f.can_use_advanced_crm !== false) {
    steps.push({
      id: "pro-customers",
      target: "pro-customers",
      route: "/dashboard",
      title: "Customer CRM & loyalty",
      description:
        "Segment repeat guests, reward loyalty points, and run retention campaigns.",
      trigger: "manual",
      placement: "right",
    });
  }

  steps.push({
    id: "pro-analytics",
    target: "pro-analytics",
    route: "/dashboard",
    title: "Analytics & AI insights",
    description:
      "Inspect revenue trends, top-selling items, and demand forecasts.",
    trigger: "manual",
    placement: "right",
  });

  return {
    id: "pro-full",
    title: "Weblyfy Pro Operations Tour",
    subtitle: "Master multi-outlet restaurant operations end-to-end.",
    mode: "pro",
    steps,
  };
}

export const FEATURE_GUIDES: Record<string, GuideDefinition> = {
  "feature-products": {
    id: "feature-products",
    title: "Products & Services Guide",
    subtitle: "Add items, prices, images, and stock toggles.",
    mode: "lite",
    steps: [
      {
        id: "fp-add",
        target: "add-product",
        route: "/dashboard/business-page/catalogue",
        title: "Add a product or service",
        description:
          "Use this form to add an item with a photo, category, and price. Toggle availability anytime.",
        trigger: "database_record_created",
        interactive: true,
        placement: "bottom",
      },
    ],
  },
  "feature-qr": {
    id: "feature-qr",
    title: "QR Code Studio Guide",
    subtitle: "Download PNG/SVG or print A4 counter posters.",
    mode: "lite",
    steps: [
      {
        id: "fq-qr",
        target: "business-qr",
        route: "/dashboard/business-page/qr",
        title: "Your storefront QR code",
        description:
          "Customers scan this QR code to open your digital business card, browse, order, or book.",
        trigger: "manual",
        interactive: true,
        placement: "bottom",
      },
    ],
  },
  "feature-orders": {
    id: "feature-orders",
    title: "Orders Inbox Guide",
    subtitle: "Accept, prepare, and complete customer orders.",
    mode: "lite",
    steps: [
      {
        id: "fo-inbox",
        target: "dashboard-orders",
        route: "/dashboard/lite/orders",
        title: "Manage incoming orders",
        description:
          "Accept new orders, track preparation, and mark payments paid. Customers see live updates automatically.",
        trigger: "manual",
        interactive: true,
        placement: "right",
      },
    ],
  },
  "feature-bookings": {
    id: "feature-bookings",
    title: "Bookings Guide",
    subtitle: "Confirm appointments and configure slot rules.",
    mode: "lite",
    steps: [
      {
        id: "fb-inbox",
        target: "bookings",
        route: "/dashboard/lite/bookings",
        title: "Appointment management",
        description:
          "Confirm or reschedule bookings and configure working hours, breaks, and slot capacity.",
        trigger: "manual",
        interactive: true,
        placement: "right",
      },
    ],
  },
  "feature-settings": {
    id: "feature-settings",
    title: "Business Settings Guide",
    subtitle: "Update hours, delivery fees, and alerts.",
    mode: "lite",
    steps: [
      {
        id: "fs-settings",
        target: "settings",
        route: "/dashboard/lite/settings",
        title: "Configure your business",
        description:
          "Manage business info, working days, order/booking rules, and notification preferences here.",
        trigger: "manual",
        interactive: true,
        placement: "right",
      },
    ],
  },
};

export const ROUTE_FIRST_VISIT_GUIDE: Record<string, string> = {
  "/dashboard/business-page/catalogue": "feature-products",
  "/dashboard/business-page/qr": "feature-qr",
  "/dashboard/lite/orders": "feature-orders",
  "/dashboard/lite/bookings": "feature-bookings",
  "/dashboard/lite/settings": "feature-settings",
};
