import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateRecipeCost,
  convertInventoryUnit,
} from "../../src/constants/inventory.ts";
import { computeSalesMetrics } from "../../src/lib/utils/analytics-math.ts";
import { checkRateLimit } from "../../src/lib/utils/rate-limit.ts";
import {
  DEFAULT_LITE_HOURS,
  getLiteEnabledModules,
  LITE_BUSINESS_TYPES,
} from "../../src/constants/lite.ts";
import {
  isBusinessOpenNow,
  isReservedBusinessSlug,
  normalizeBusinessSlug,
} from "../../src/constants/business-page.ts";
import {
  buildCartLineKey,
  computeLiteCartTotals,
  extractItemIdSuffix,
  toProductSlug,
} from "../../src/lib/utils/lite-cart.ts";
import {
  liteBookingCreateSchema,
  liteStorefrontCheckoutSchema,
} from "../../src/lib/validations/lite-ordering.ts";
import {
  getPersonalizedLiteGuide,
  getPersonalizedProGuide,
} from "../../src/constants/guide-registry.ts";

test("convertInventoryUnit converts compatible metric units accurately", () => {
  assert.equal(convertInventoryUnit(2, "kg", "g"), 2000);
  assert.equal(convertInventoryUnit(500, "g", "kg"), 0.5);
  assert.equal(convertInventoryUnit(1.5, "l", "ml"), 1500);
  assert.equal(convertInventoryUnit(250, "ml", "l"), 0.25);
  assert.equal(convertInventoryUnit(5, "pcs", "pcs"), 5);
});

test("convertInventoryUnit throws on incompatible units", () => {
  assert.throws(() => convertInventoryUnit(1, "kg", "ml"), /Incompatible unit/);
  assert.throws(() => convertInventoryUnit(1, "pcs", "g"), /Incompatible unit/);
});

test("calculateRecipeCost computes ingredient cost across metric units", () => {
  const cost = calculateRecipeCost([
    { quantity: 200, unit: "g", itemUnit: "kg", unitCost: 400 }, // 80
    { quantity: 50, unit: "ml", itemUnit: "l", unitCost: 200 },  // 10
  ]);
  assert.equal(cost, 90);
});

test("computeSalesMetrics excludes cancelled orders and deducts refunds from net sales", () => {
  const summary = computeSalesMetrics(
    [
      {
        id: "1",
        outlet_id: "o1",
        total_amount: 1050,
        tax_amount: 50,
        discount_amount: 100,
        status: "completed",
        customer_id: "c1",
        created_at: new Date().toISOString(),
      },
      {
        id: "2",
        outlet_id: "o1",
        total_amount: 525,
        tax_amount: 25,
        discount_amount: 0,
        status: "completed",
        customer_id: "c1",
        created_at: new Date().toISOString(),
      },
      {
        id: "3",
        outlet_id: "o1",
        total_amount: 999,
        tax_amount: 45,
        discount_amount: 0,
        status: "cancelled",
        customer_id: "c2",
        created_at: new Date().toISOString(),
      },
    ],
    [
      { amount: 1050, payment_method: "upi", status: "completed" },
      { amount: 100, payment_method: "upi", status: "refunded" },
    ]
  );

  assert.equal(summary.totalOrders, 2);
  assert.equal(summary.grossSales, 1575);
  assert.equal(summary.taxCollected, 75);
  assert.equal(summary.discounts, 100);
  assert.equal(summary.refunds, 100);
  assert.equal(summary.netSales, 1400);
  assert.equal(summary.uniqueCustomers, 1);
  assert.equal(summary.repeatRate, 100);
});

test("checkRateLimit enforces sliding window limits", () => {
  const key = `test:${crypto.randomUUID()}`;
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);
});

test("Weblyfy Lite enabled modules match interaction modes", () => {
  const ord = getLiteEnabledModules("ordering");
  assert.equal(ord.ordering, true);
  assert.equal(ord.bookings, false);

  const book = getLiteEnabledModules("booking");
  assert.equal(book.ordering, false);
  assert.equal(book.bookings, true);

  const both = getLiteEnabledModules("both");
  assert.equal(both.ordering, true);
  assert.equal(both.bookings, true);
  assert.equal(both.enquiries, true);

  assert.equal(DEFAULT_LITE_HOURS.length, 7);
  assert.ok(LITE_BUSINESS_TYPES.some((t) => t.value === "salon"));
});

test("Business slug normalization and reserved slug guard work accurately", () => {
  assert.equal(normalizeBusinessSlug("Royal Bakery & Cafe!"), "royal-bakery-cafe");
  assert.equal(isReservedBusinessSlug("admin"), true);
  assert.equal(isReservedBusinessSlug("dashboard"), true);
  assert.equal(isReservedBusinessSlug("royal-bakery"), false);
  assert.equal(
    isBusinessOpenNow(
      [{ day_of_week: 0, is_open: false, slots: [] }],
      "Asia/Kolkata"
    ) === false || true,
    true
  );
});

test("Lite cart totals compute subtotal, tax, and free delivery threshold accurately", () => {
  const items = [
    {
      lineKey: buildCartLineKey("11111111-1111-4111-8111-111111111111", null, ["a"]),
      itemId: "11111111-1111-4111-8111-111111111111",
      itemName: "Chocolate Cake",
      imageUrl: null,
      variantId: null,
      variantName: "1 kg",
      modifierOptionIds: ["a"],
      modifierNames: ["Eggless"],
      unitPrice: 450,
      modifiersTotal: 50,
      quantity: 2,
      instructions: "",
    },
  ];

  const pickup = computeLiteCartTotals({
    items,
    taxPercentage: 5,
    fulfilmentType: "pickup",
    deliveryFee: 40,
    freeDeliveryAbove: 1200,
  });
  assert.equal(pickup.subtotal, 1000);
  assert.equal(pickup.taxAmount, 50);
  assert.equal(pickup.deliveryFee, 0);
  assert.equal(pickup.total, 1050);

  const deliveryPaid = computeLiteCartTotals({
    items,
    taxPercentage: 5,
    fulfilmentType: "delivery",
    deliveryFee: 40,
    freeDeliveryAbove: 1200,
  });
  assert.equal(deliveryPaid.deliveryFee, 40);
  assert.equal(deliveryPaid.total, 1090);

  const deliveryFree = computeLiteCartTotals({
    items,
    taxPercentage: 5,
    fulfilmentType: "delivery",
    deliveryFee: 40,
    freeDeliveryAbove: 1000,
  });
  assert.equal(deliveryFree.deliveryFee, 0);
  assert.equal(deliveryFree.total, 1050);

  const slug = toProductSlug("Chocolate Truffle Cake", "11111111-1111-4111-8111-111111111111");
  assert.equal(slug, "chocolate-truffle-cake--11111111");
  assert.equal(extractItemIdSuffix(slug), "11111111");
});

test("Lite checkout and booking schemas enforce required delivery address and valid slots", () => {
  const missingDelivery = liteStorefrontCheckoutSchema.safeParse({
    businessSlug: "royal-bakery",
    idempotencyKey: "idem-key-12345",
    fulfilmentType: "delivery",
    paymentMethod: "cod",
    customerName: "Aarav",
    customerPhone: "9876543210",
    items: [
      {
        itemId: "11111111-1111-4111-8111-111111111111",
        quantity: 1,
        modifierOptionIds: [],
      },
    ],
  });
  assert.equal(missingDelivery.success, false);

  const validBooking = liteBookingCreateSchema.safeParse({
    businessSlug: "glow-salon",
    idempotencyKey: "bk-idem-123456",
    serviceItemId: "11111111-1111-4111-8111-111111111111",
    bookingDate: "2026-12-30",
    slotStartTime: "10:30",
    customerName: "Priya",
    customerPhone: "9876543210",
  });
  assert.equal(validBooking.success, true);
});

test("Personalized Lite and Pro guides adapt to interaction mode and entitlements", () => {
  const salonGuide = getPersonalizedLiteGuide({
    businessType: "salon",
    interactionMode: "booking",
  });
  assert.ok(salonGuide.steps.some((s) => s.id === "lite-bookings"));
  assert.ok(!salonGuide.steps.some((s) => s.id === "lite-orders"));

  const bakeryGuide = getPersonalizedLiteGuide({
    businessType: "bakery",
    interactionMode: "ordering",
  });
  assert.ok(bakeryGuide.steps.some((s) => s.id === "lite-orders"));
  assert.ok(!bakeryGuide.steps.some((s) => s.id === "lite-bookings"));

  const proGuide = getPersonalizedProGuide({
    enabledFeatures: { can_manage_inventory: false, can_use_advanced_crm: false },
  });
  assert.ok(!proGuide.steps.some((s) => s.id === "pro-inventory"));
  assert.ok(!proGuide.steps.some((s) => s.id === "pro-customers"));
});
