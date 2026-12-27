"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { INVENTORY_UNITS, type InventoryUnit } from "@/constants/inventory";
import {
  advanceStockTransferAction,
  createPurchaseOrderAction,
  createStockTransferAction,
  receivePurchaseOrderGrnAction,
  recordStockAdjustmentAction,
  recordWastageAction,
  saveInventoryCategoryAction,
  saveInventoryItemAction,
  saveInventorySettingsAction,
  saveInventorySupplierAction,
  saveRecipeAction,
  updatePurchaseOrderStatusAction,
} from "@/services/inventory-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CategoryForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveInventoryCategoryAction({ name, description });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Inventory category added.");
    setName("");
    setDescription("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Add Category</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Category Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Dairy & Paneer" required />
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Fresh dairy items" />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Add Category"}</Button>
      </div>
    </form>
  );
}

export function SupplierForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [gstin, setGstin] = React.useState("");
  const [paymentTerms, setPaymentTerms] = React.useState("Net 15");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveInventorySupplierAction({ name, contactPerson, phone, email, gstin, paymentTerms });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Supplier added.");
    setName("");
    setContactPerson("");
    setPhone("");
    setEmail("");
    setGstin("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Add Supplier</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Supplier Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Amul Fresh Distributors" required />
        </div>
        <div className="space-y-1.5">
          <Label>Contact Person</Label>
          <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Rajesh Sharma" />
        </div>
        <div className="space-y-1.5">
          <Label>Phone</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" />
        </div>
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>GSTIN</Label>
          <Input value={gstin} onChange={(e) => setGstin(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Payment Terms</Label>
          <Input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Add Supplier"}</Button>
      </div>
    </form>
  );
}

export function InventoryItemForm({
  outlets,
  categories,
  suppliers,
}: {
  outlets: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [outletId, setOutletId] = React.useState(outlets[0]?.id ?? "");
  const [categoryId, setCategoryId] = React.useState("");
  const [supplierId, setSupplierId] = React.useState("");
  const [name, setName] = React.useState("");
  const [sku, setSku] = React.useState("");
  const [unit, setUnit] = React.useState<InventoryUnit>("kg");
  const [purchasePrice, setPurchasePrice] = React.useState("0");
  const [currentStock, setCurrentStock] = React.useState("0");
  const [reorderLevel, setReorderLevel] = React.useState("5");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveInventoryItemAction({
      outletId,
      categoryId,
      preferredSupplierId: supplierId,
      name,
      sku,
      unit,
      purchasePrice: Number(purchasePrice),
      currentStock: Number(currentStock),
      minStock: Number(reorderLevel),
      reorderLevel: Number(reorderLevel),
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Inventory item saved.");
    router.push("/dashboard/inventory/items");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Outlet</Label>
          <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm" required>
            {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Item Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Fresh Malai Paneer" required />
        </div>
        <div className="space-y-1.5">
          <Label>SKU</Label>
          <Input value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} placeholder="ING-PAN-01" required />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
            <option value="">Uncategorized</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Preferred Supplier</Label>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
            <option value="">None</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Unit</Label>
          <select value={unit} onChange={(e) => setUnit(e.target.value as InventoryUnit)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
            {INVENTORY_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Purchase Price (INR per unit)</Label>
          <Input type="number" step="0.01" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Opening Stock</Label>
          <Input type="number" step="0.001" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Reorder Level</Label>
          <Input type="number" step="0.001" value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} required />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Create Item"}</Button>
      </div>
    </form>
  );
}

export function PurchaseOrderForm({
  outlets,
  suppliers,
  items,
}: {
  outlets: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
  items: Array<{ id: string; name: string; unit: string; purchase_price: number }>;
}) {
  const router = useRouter();
  const [outletId, setOutletId] = React.useState(outlets[0]?.id ?? "");
  const [supplierId, setSupplierId] = React.useState(suppliers[0]?.id ?? "");
  const [notes, setNotes] = React.useState("");
  const [lines, setLines] = React.useState<Array<{ inventoryItemId: string; quantityOrdered: string; unitPrice: string; taxRate: string }>>([
    { inventoryItemId: items[0]?.id ?? "", quantityOrdered: "10", unitPrice: String(items[0]?.purchase_price ?? 0), taxRate: "5" },
  ]);
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createPurchaseOrderAction({
      outletId,
      supplierId,
      notes,
      items: lines.map((l) => ({
        inventoryItemId: l.inventoryItemId,
        quantityOrdered: Number(l.quantityOrdered),
        unitPrice: Number(l.unitPrice),
        taxRate: Number(l.taxRate),
      })),
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Purchase order created.");
    router.push("/dashboard/inventory/purchase-orders");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Outlet</Label>
          <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm" required>
            {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Supplier</Label>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm" required>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Notes</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Weekly restock" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Order Items</Label>
          <Button type="button" size="sm" variant="outline" onClick={() => setLines([...lines, { inventoryItemId: items[0]?.id ?? "", quantityOrdered: "1", unitPrice: "0", taxRate: "5" }])}>
            <Plus className="mr-1 h-3.5 w-3.5" /> Add Line
          </Button>
        </div>
        {lines.map((line, idx) => (
          <div key={idx} className="grid gap-3 sm:grid-cols-5 items-end">
            <div className="sm:col-span-2">
              <select
                value={line.inventoryItemId}
                onChange={(e) => {
                  const copy = [...lines];
                  copy[idx].inventoryItemId = e.target.value;
                  setLines(copy);
                }}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
              </select>
            </div>
            <Input type="number" step="0.01" value={line.quantityOrdered} onChange={(e) => { const c = [...lines]; c[idx].quantityOrdered = e.target.value; setLines(c); }} placeholder="Qty" />
            <Input type="number" step="0.01" value={line.unitPrice} onChange={(e) => { const c = [...lines]; c[idx].unitPrice = e.target.value; setLines(c); }} placeholder="Rate" />
            <div className="flex gap-2">
              <Input type="number" step="0.01" value={line.taxRate} onChange={(e) => { const c = [...lines]; c[idx].taxRate = e.target.value; setLines(c); }} placeholder="GST %" />
              {lines.length > 1 && (
                <Button type="button" size="icon" variant="ghost" onClick={() => setLines(lines.filter((_, i) => i !== idx))}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy || items.length === 0}>{busy ? "Submitting..." : "Submit PO for Approval"}</Button>
      </div>
    </form>
  );
}

export function PoActionsBar({ poId, status }: { poId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function run(next: "approved" | "ordered" | "closed" | "cancelled") {
    setBusy(true);
    const res = await updatePurchaseOrderStatusAction(poId, next);
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(`PO marked ${next}.`);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "pending_approval" && (
        <Button size="sm" disabled={busy} onClick={() => run("approved")}>Approve PO</Button>
      )}
      {status === "approved" && (
        <Button size="sm" disabled={busy} onClick={() => run("ordered")}>Mark Ordered</Button>
      )}
      {status === "received" && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run("closed")}>Close PO</Button>
      )}
      {["draft", "pending_approval", "approved"].includes(status) && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run("cancelled")}>Cancel</Button>
      )}
    </div>
  );
}

export function GrnReceiveForm({
  poId,
  items,
}: {
  poId: string;
  items: Array<{ id: string; inventory_item_id: string; quantity_ordered: number; quantity_received: number; item?: { name: string; unit: string } | null }>;
}) {
  const router = useRouter();
  const [invoiceNo, setInvoiceNo] = React.useState("");
  const [qtyMap, setQtyMap] = React.useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, String(Math.max(0, Number(i.quantity_ordered) - Number(i.quantity_received)))]))
  );
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await receivePurchaseOrderGrnAction({
      poId,
      supplierInvoiceNumber: invoiceNo,
      items: items.map((i) => ({
        poItemId: i.id,
        inventoryItemId: i.inventory_item_id,
        quantityAccepted: Number(qtyMap[i.id] ?? 0),
        quantityDamaged: 0,
      })),
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(`GRN ${res.grnNumber} recorded.`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-[#111827]">Receive Goods (GRN)</h3>
        <Input className="max-w-xs" placeholder="Supplier Invoice #" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
      </div>
      <div className="space-y-2">
        {items.map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] pb-2 text-sm">
            <span>{i.item?.name ?? "Item"} (Ordered: {i.quantity_ordered}, Recv: {i.quantity_received} {i.item?.unit})</span>
            <Input
              type="number"
              step="0.001"
              className="w-28"
              value={qtyMap[i.id] ?? "0"}
              onChange={(e) => setQtyMap({ ...qtyMap, [i.id]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Posting GRN..." : "Post GRN & Update Stock"}</Button>
      </div>
    </form>
  );
}

export function StockAdjustmentForm({
  outlets,
  items,
}: {
  outlets: Array<{ id: string; name: string }>;
  items: Array<{ id: string; name: string; unit: string }>;
}) {
  const router = useRouter();
  const [outletId, setOutletId] = React.useState(outlets[0]?.id ?? "");
  const [itemId, setItemId] = React.useState(items[0]?.id ?? "");
  const [delta, setDelta] = React.useState("1");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await recordStockAdjustmentAction({
      outletId,
      inventoryItemId: itemId,
      movementType: "manual_adjustment",
      quantityDelta: Number(delta),
      reason,
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Stock movement posted.");
    setReason("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Manual Stock Adjustment</h2>
      <div className="grid gap-4 sm:grid-cols-4">
        <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
        </select>
        <Input type="number" step="0.001" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="+/- Qty" required />
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit correction reason" required />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || items.length === 0}>{busy ? "Posting..." : "Post Adjustment"}</Button>
      </div>
    </form>
  );
}

export function WastageForm({
  outlets,
  items,
}: {
  outlets: Array<{ id: string; name: string }>;
  items: Array<{ id: string; name: string; unit: string }>;
}) {
  const router = useRouter();
  const [outletId, setOutletId] = React.useState(outlets[0]?.id ?? "");
  const [itemId, setItemId] = React.useState(items[0]?.id ?? "");
  const [quantity, setQuantity] = React.useState("1");
  const [wastageType, setWastageType] = React.useState<"spoiled" | "expired" | "kitchen_wastage" | "damaged">("kitchen_wastage");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await recordWastageAction({
      outletId,
      inventoryItemId: itemId,
      quantity: Number(quantity),
      wastageType,
      reason,
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Wastage logged and deducted.");
    setReason("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Record Wastage</h2>
      <div className="grid gap-4 sm:grid-cols-5">
        <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
        </select>
        <select value={wastageType} onChange={(e) => setWastageType(e.target.value as "spoiled" | "expired" | "kitchen_wastage" | "damaged")} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          <option value="kitchen_wastage">Kitchen Wastage</option>
          <option value="spoiled">Spoiled</option>
          <option value="expired">Expired</option>
          <option value="damaged">Damaged</option>
        </select>
        <Input type="number" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Qty" required />
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" required />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || items.length === 0}>{busy ? "Recording..." : "Log Wastage"}</Button>
      </div>
    </form>
  );
}

export function RecipeForm({
  menuItems,
  inventoryItems,
}: {
  menuItems: Array<{ id: string; name: string }>;
  inventoryItems: Array<{ id: string; name: string; unit: string }>;
}) {
  const router = useRouter();
  const [menuItemId, setMenuItemId] = React.useState(menuItems[0]?.id ?? "");
  const [ingredientId, setIngredientId] = React.useState(inventoryItems[0]?.id ?? "");
  const [quantity, setQuantity] = React.useState("200");
  const [unit, setUnit] = React.useState<InventoryUnit>("g");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveRecipeAction({
      menuItemId,
      yieldQuantity: 1,
      ingredients: [{ inventoryItemId: ingredientId, quantity: Number(quantity), unit }],
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Recipe BOM saved.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Create Recipe / BOM</h2>
      <div className="grid gap-4 sm:grid-cols-4">
        <select value={menuItemId} onChange={(e) => setMenuItemId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {menuItems.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select value={ingredientId} onChange={(e) => setIngredientId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {inventoryItems.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
        </select>
        <Input type="number" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        <select value={unit} onChange={(e) => setUnit(e.target.value as InventoryUnit)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {INVENTORY_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
        </select>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || menuItems.length === 0 || inventoryItems.length === 0}>{busy ? "Saving..." : "Save Recipe"}</Button>
      </div>
    </form>
  );
}

export function TransferForm({
  outlets,
  items,
}: {
  outlets: Array<{ id: string; name: string }>;
  items: Array<{ id: string; name: string; unit: string }>;
}) {
  const router = useRouter();
  const [sourceOutletId, setSourceOutletId] = React.useState(outlets[0]?.id ?? "");
  const [destinationOutletId, setDestinationOutletId] = React.useState(outlets[1]?.id ?? outlets[0]?.id ?? "");
  const [sourceItemId, setSourceItemId] = React.useState(items[0]?.id ?? "");
  const [qty, setQty] = React.useState("5");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createStockTransferAction({
      sourceOutletId,
      destinationOutletId,
      items: [{ sourceItemId, quantityRequested: Number(qty) }],
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Stock transfer requested.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#111827]">Request Outlet Stock Transfer</h2>
      <div className="grid gap-4 sm:grid-cols-4">
        <select value={sourceOutletId} onChange={(e) => setSourceOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {outlets.map((o) => <option key={o.id} value={o.id}>From: {o.name}</option>)}
        </select>
        <select value={destinationOutletId} onChange={(e) => setDestinationOutletId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {outlets.map((o) => <option key={o.id} value={o.id}>To: {o.name}</option>)}
        </select>
        <select value={sourceItemId} onChange={(e) => setSourceItemId(e.target.value)} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
          {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
        </select>
        <Input type="number" step="0.001" value={qty} onChange={(e) => setQty(e.target.value)} required />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || outlets.length < 2 || items.length === 0}>{busy ? "Requesting..." : "Create Transfer"}</Button>
      </div>
    </form>
  );
}

export function TransferStatusButton({ transferId, status }: { transferId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const nextMap: Record<string, "approved" | "dispatched" | "received" | undefined> = {
    requested: "approved",
    approved: "dispatched",
    dispatched: "received",
  };
  const next = nextMap[status];
  if (!next) return null;

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await advanceStockTransferAction(transferId, next);
        setBusy(false);
        if (res.error) return toast.error(res.error);
        toast.success(`Transfer ${next}.`);
        router.refresh();
      }}
    >
      Mark {next}
    </Button>
  );
}

export function InventorySettingsForm({
  settings,
}: {
  settings: {
    deduction_policy: "on_acceptance" | "on_fulfilment";
    wastage_approval_threshold: number;
    low_stock_alerts_enabled: boolean;
    expiry_alert_days: number;
  } | null;
}) {
  const router = useRouter();
  const [deductionPolicy, setDeductionPolicy] = React.useState<"on_acceptance" | "on_fulfilment">(
    settings?.deduction_policy ?? "on_fulfilment"
  );
  const [threshold, setThreshold] = React.useState(String(settings?.wastage_approval_threshold ?? 1000));
  const [alerts, setAlerts] = React.useState(settings?.low_stock_alerts_enabled ?? true);
  const [expiryDays, setExpiryDays] = React.useState(String(settings?.expiry_alert_days ?? 7));
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveInventorySettingsAction({
      deductionPolicy,
      wastageApprovalThreshold: Number(threshold),
      lowStockAlertsEnabled: alerts,
      expiryAlertDays: Number(expiryDays),
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Inventory settings saved.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Recipe Stock Deduction Policy</Label>
          <select value={deductionPolicy} onChange={(e) => setDeductionPolicy(e.target.value as "on_acceptance" | "on_fulfilment")} className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
            <option value="on_fulfilment">On Order Fulfilment / Kitchen Ready (Recommended)</option>
            <option value="on_acceptance">On Kitchen Acceptance</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Wastage Manager Approval Threshold (INR)</Label>
          <Input type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Near-Expiry Alert Window (Days)</Label>
          <Input type="number" value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 pt-6 text-sm text-[#111827]">
          <input type="checkbox" checked={alerts} onChange={(e) => setAlerts(e.target.checked)} />
          Enable Low-Stock Alerts
        </label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save Settings"}</Button>
      </div>
    </form>
  );
}
