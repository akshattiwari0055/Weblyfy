"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Edit3,
  Eye,
  Globe,
  GripVertical,
  Plus,
  Search,
  Settings,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { MenuImageUploader } from "@/components/menu/menu-image-uploader";
import { MenuPreview } from "@/components/menu/menu-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MENU_TYPE_OPTIONS,
  type MenuCategoryRecord,
  type MenuItemRecord,
  type MenuItemVariantRecord,
  type MenuRecord,
  type MenuTypeValue,
  type ModifierGroupRecord,
} from "@/constants/menu";
import { cn } from "@/lib/utils/cn";
import {
  bulkUpdateItemAvailabilityAction,
  createCategoryAction,
  createMenuItemAction,
  deleteCategoryAction,
  deleteMenuItemAction,
  duplicateMenuItemAction,
  reorderCategoriesAction,
  updateCategoryAction,
  updateMenuAction,
  updateMenuStatusAction,
} from "@/services/menu-actions";
import type { RestaurantOutlet } from "@/types/database";

interface MenuEditorProps {
  organisationId: string;
  organisationName: string;
  outlets: RestaurantOutlet[];
  menu: MenuRecord;
  initialCategories: MenuCategoryRecord[];
  items: MenuItemRecord[];
  variants: MenuItemVariantRecord[];
  modifierGroups: ModifierGroupRecord[];
  assignedOutletIds: string[];
  defaultPreviewOpen?: boolean;
}

export function MenuEditor({
  organisationId,
  organisationName,
  outlets,
  menu,
  initialCategories,
  items,
  variants,
  modifierGroups,
  assignedOutletIds,
  defaultPreviewOpen = false,
}: MenuEditorProps) {
  const router = useRouter();
  const [categories, setCategories] =
    React.useState<MenuCategoryRecord[]>(initialCategories);
  const [selectedCatId, setSelectedCatId] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [selectedItemIds, setSelectedItemIds] = React.useState<string[]>([]);
  const [draggedCatId, setDraggedCatId] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(defaultPreviewOpen);

  // Modals
  const [menuSettingsOpen, setMenuSettingsOpen] = React.useState(false);
  const [catModal, setCatModal] = React.useState<{
    mode: "create" | "edit";
    category?: MenuCategoryRecord;
  } | null>(null);
  const [itemModalOpen, setItemModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<
    | { type: "category"; id: string; name: string }
    | { type: "item"; id: string; name: string }
    | null
  >(null);

  // Menu settings form state
  const [menuName, setMenuName] = React.useState(menu.name);
  const [menuDesc, setMenuDesc] = React.useState(menu.description ?? "");
  const [menuType, setMenuType] = React.useState<MenuTypeValue>(menu.menu_type);
  const [menuOutlets, setMenuOutlets] =
    React.useState<string[]>(assignedOutletIds);

  // Category form state
  const [catName, setCatName] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");
  const [catImg, setCatImg] = React.useState<string | null>(null);
  const [catActive, setCatActive] = React.useState(true);

  // Quick Add Item form state
  const [newItemName, setNewItemName] = React.useState("");
  const [newItemCatId, setNewItemCatId] = React.useState(
    initialCategories[0]?.id ?? ""
  );
  const [newItemPrice, setNewItemPrice] = React.useState("199");
  const [newItemShortDesc, setNewItemShortDesc] = React.useState("");
  const [isBusy, setIsBusy] = React.useState(false);

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat =
        selectedCatId === "all" || item.category_id === selectedCatId;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.short_description ?? "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [items, selectedCatId, search]);

  function openCreateCategory() {
    setCatName("");
    setCatDesc("");
    setCatImg(null);
    setCatActive(true);
    setCatModal({ mode: "create" });
  }

  function openEditCategory(cat: MenuCategoryRecord) {
    setCatName(cat.name);
    setCatDesc(cat.description ?? "");
    setCatImg(cat.image_url);
    setCatActive(cat.is_active);
    setCatModal({ mode: "edit", category: cat });
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catModal) return;
    setIsBusy(true);
    const payload = {
      menuId: menu.id,
      name: catName,
      description: catDesc,
      image_url: catImg,
      is_active: catActive,
    };

    const res =
      catModal.mode === "create"
        ? await createCategoryAction(payload)
        : await updateCategoryAction(catModal.category!.id, payload);
    setIsBusy(false);

    if (res.error) return toast.error(res.error);
    toast.success(
      catModal.mode === "create" ? "Category created." : "Category updated."
    );
    setCatModal(null);
    router.refresh();
  }

  async function handleDropCategory(targetId: string) {
    if (!draggedCatId || draggedCatId === targetId) return;
    const oldIndex = categories.findIndex((c) => c.id === draggedCatId);
    const newIndex = categories.findIndex((c) => c.id === targetId);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    setCategories(reordered);
    setDraggedCatId(null);

    const res = await reorderCategoriesAction(
      menu.id,
      reordered.map((c) => c.id)
    );
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Category order updated.");
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    setIsBusy(true);
    const res = await createMenuItemAction({
      menuId: menu.id,
      category_id: newItemCatId,
      name: newItemName,
      short_description: newItemShortDesc,
      tags: ["veg"],
      base_price: Number(newItemPrice) || 0,
      tax_category: "standard_gst",
      use_variant_pricing: false,
      is_available: true,
      availability_status: "available",
    });
    setIsBusy(false);

    if (res.error) return toast.error(res.error);
    toast.success("Item added.");
    setItemModalOpen(false);
    setNewItemName("");
    setNewItemShortDesc("");
    router.refresh();
  }

  async function handleSaveMenuSettings(e: React.FormEvent) {
    e.preventDefault();
    setIsBusy(true);
    const res = await updateMenuAction(menu.id, {
      name: menuName,
      description: menuDesc,
      menu_type: menuType,
      status: menu.status,
      outletIds: menuOutlets,
      schedule_start: menu.availability_schedule?.start ?? "00:00",
      schedule_end: menu.availability_schedule?.end ?? "23:59",
    });
    setIsBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Menu settings updated.");
    setMenuSettingsOpen(false);
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsBusy(true);
    const res =
      deleteTarget.type === "category"
        ? await deleteCategoryAction(deleteTarget.id, menu.id)
        : await deleteMenuItemAction(deleteTarget.id, menu.id);
    setIsBusy(false);

    if (res.error) {
      toast.error(res.error);
      setDeleteTarget(null);
      return;
    }

    toast.success(`${deleteTarget.name} deleted.`);
    setDeleteTarget(null);
    router.refresh();
  }

  async function handleBulkAvailability(isAvailable: boolean) {
    setIsBusy(true);
    const res = await bulkUpdateItemAvailabilityAction(
      selectedItemIds,
      isAvailable
    );
    setIsBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(
      `${selectedItemIds.length} item(s) marked ${
        isAvailable ? "available" : "unavailable"
      }.`
    );
    setSelectedItemIds([]);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-center">
        <div>
          <Link
            href="/dashboard/menu"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Menus
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">{menu.name}</h1>
            <Badge
              variant={
                menu.status === "published"
                  ? "success"
                  : menu.status === "draft"
                  ? "warning"
                  : "secondary"
              }
            >
              {menu.status}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMenuSettingsOpen(true)}
          >
            <Settings className="h-3.5 w-3.5" />
            Settings &amp; Outlets
          </Button>
          {menu.status !== "published" ? (
            <Button
              type="button"
              size="sm"
              className="bg-emerald-600 text-white hover:bg-emerald-500"
              onClick={async () => {
                const res = await updateMenuStatusAction(menu.id, "published");
                if (res.error) return toast.error(res.error);
                toast.success("Menu published!");
                router.refresh();
              }}
            >
              <Globe className="h-3.5 w-3.5" />
              Publish Menu
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await updateMenuStatusAction(menu.id, "draft");
                if (res.error) return toast.error(res.error);
                toast.success("Menu unpublished to draft.");
                router.refresh();
              }}
            >
              Unpublish
            </Button>
          )}
        </div>
      </div>

      {/* Main Split Editor: Categories Sidebar + Items List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Sidebar */}
        <aside className="rounded-xl border border-border bg-surface p-4 shadow-2xs lg:col-span-4 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Categories</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openCreateCategory}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Drag categories to reorder display sequence.
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedCatId("all")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium cursor-pointer",
                selectedCatId === "all"
                  ? "bg-[#E62E4D]/10 text-[#E62E4D]"
                  : "hover:bg-muted"
              )}
            >
              <span>All Categories</span>
              <span className="font-mono">{items.length}</span>
            </button>

            {categories.map((cat) => {
              const count = items.filter((i) => i.category_id === cat.id).length;
              return (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={() => setDraggedCatId(cat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => void handleDropCategory(cat.id)}
                  className={cn(
                    "group flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition-colors",
                    selectedCatId === cat.id
                      ? "border-[#E62E4D]/40 bg-[#E62E4D]/10 text-[#E62E4D]"
                      : "border-transparent hover:bg-muted"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCatId(cat.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                  >
                    <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted-foreground" />
                    <span className="truncate font-medium">{cat.name}</span>
                    {!cat.is_active && (
                      <Badge variant="secondary" className="text-[10px]">
                        Hidden
                      </Badge>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <span className="mr-1 font-mono text-[11px] text-muted-foreground">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: "category",
                          id: cat.id,
                          name: cat.name,
                        })
                      }
                      aria-label={`Delete ${cat.name}`}
                      className="rounded p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Items Panel */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items in this menu..."
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs focus:border-[#E62E4D] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedItemIds.length > 0 && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => void handleBulkAvailability(true)}
                  >
                    Enable ({selectedItemIds.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => void handleBulkAvailability(false)}
                  >
                    Disable ({selectedItemIds.length})
                  </Button>
                </>
              )}
              <Button
                type="button"
                size="sm"
                disabled={categories.length === 0}
                onClick={() => {
                  setNewItemCatId(
                    selectedCatId !== "all"
                      ? selectedCatId
                      : categories[0]?.id ?? ""
                  );
                  setItemModalOpen(true);
                }}
                className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </div>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="Create a category first"
              description="Add at least one category (e.g. Starters, Main Course, Beverages) before adding menu items."
              action={
                <Button
                  type="button"
                  onClick={openCreateCategory}
                  className="bg-[#E62E4D] text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add First Category
                </Button>
              }
            />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No menu items yet"
              description="Add dishes to this category, then configure variants, add-ons, and outlet pricing."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                const checked = selectedItemIds.includes(item.id);
                const catNameLookup =
                  categories.find((c) => c.id === item.category_id)?.name ??
                  "â€”";
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-2xs sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          setSelectedItemIds((prev) =>
                            v
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id)
                          )
                        }
                      />
                      {item.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <UtensilsCrossed className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold">
                            {item.name}
                          </p>
                          {!item.is_available && (
                            <Badge variant="destructive" className="text-[10px]">
                              Unavailable
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {catNameLookup} Â·{" "}
                          <span className="font-mono font-medium text-foreground">
                            â‚¹{Number(item.base_price)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/menu/items/${item.id}`}>
                          Edit Details
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        title="Duplicate item"
                        onClick={async () => {
                          const res = await duplicateMenuItemAction(item.id);
                          if (res.error) return toast.error(res.error);
                          toast.success("Item duplicated.");
                          router.refresh();
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        title="Delete item"
                        onClick={() =>
                          setDeleteTarget({
                            type: "item",
                            id: item.id,
                            name: item.name,
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Category Modal */}
      <Dialog
        open={Boolean(catModal)}
        onOpenChange={(open) => !open && setCatModal(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {catModal?.mode === "create" ? "Add Category" : "Edit Category"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCategory} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Category name *</Label>
              <Input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Starters"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Small plates and tandoor appetisers"
              />
            </div>
            <MenuImageUploader
              organisationId={organisationId}
              folder="categories"
              label="Category Image"
              value={catImg}
              onChange={setCatImg}
            />
            <div className="flex items-center gap-2">
              <Checkbox
                id="catActive"
                checked={catActive}
                onCheckedChange={(v) => setCatActive(Boolean(v))}
              />
              <Label htmlFor="catActive" className="cursor-pointer">
                Category active in customer menu
              </Label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatModal(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isBusy}
                className="bg-[#E62E4D] text-white"
              >
                Save Category
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Add Item Modal */}
      <Dialog open={itemModalOpen} onOpenChange={setItemModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Menu Item</DialogTitle>
            <DialogDescription>
              Create the item here, then open its full editor for variants,
              add-ons, and outlet pricing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateItem} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <select
                value={newItemCatId}
                onChange={(e) => setNewItemCatId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Item name *</Label>
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Paneer Tikka Masala"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Base price (â‚¹) *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Short description</Label>
              <Input
                value={newItemShortDesc}
                onChange={(e) => setNewItemShortDesc(e.target.value)}
                placeholder="Char-grilled cottage cheese in spiced tomato gravy"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setItemModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isBusy}
                className="bg-[#E62E4D] text-white"
              >
                Create Item
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Menu Settings Modal */}
      <Dialog open={menuSettingsOpen} onOpenChange={setMenuSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Menu Settings &amp; Outlet Assignments</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveMenuSettings} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Menu name</Label>
              <Input
                value={menuName}
                onChange={(e) => setMenuName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Menu type</Label>
              <select
                value={menuType}
                onChange={(e) => setMenuType(e.target.value as MenuTypeValue)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                {MENU_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={menuDesc}
                onChange={(e) => setMenuDesc(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Assigned Outlets</Label>
              <div className="grid grid-cols-1 gap-2">
                {outlets.map((o) => (
                  <label
                    key={o.id}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs cursor-pointer"
                  >
                    <Checkbox
                      checked={menuOutlets.includes(o.id)}
                      onCheckedChange={(v) =>
                        setMenuOutlets((prev) =>
                          v
                            ? [...prev, o.id]
                            : prev.filter((id) => id !== o.id)
                        )
                      }
                    />
                    <span>{o.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMenuSettingsOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isBusy}
                className="bg-[#E62E4D] text-white"
              >
                Save Settings
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.name}?</DialogTitle>
            <DialogDescription>
              {deleteTarget?.type === "category"
                ? "Categories containing items cannot be deleted until items are moved or removed."
                : "This permanently deletes the menu item, its variants, add-ons, and outlet overrides."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isBusy}
              onClick={() => void handleConfirmDelete()}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Live Customer Preview */}
      <MenuPreview
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        organisationName={organisationName}
        menu={menu}
        categories={categories}
        items={items}
        variants={variants}
        modifierGroups={modifierGroups}
      />
    </div>
  );
}
