"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MENU_TYPE_OPTIONS, type MenuTypeValue } from "@/constants/menu";
import { createMenuAction } from "@/services/menu-actions";
import type { RestaurantOutlet } from "@/types/database";

interface NewMenuFormProps {
  outlets: RestaurantOutlet[];
}

export function NewMenuForm({ outlets }: NewMenuFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [menuType, setMenuType] = React.useState<MenuTypeValue>("all_day");
  const [selectedOutlets, setSelectedOutlets] = React.useState<string[]>(() =>
    outlets.map((o) => o.id)
  );
  const [scheduleStart, setScheduleStart] = React.useState("00:00");
  const [scheduleEnd, setScheduleEnd] = React.useState("23:59");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await createMenuAction({
      name,
      description,
      menu_type: menuType,
      status: "draft",
      outletIds: selectedOutlets,
      schedule_start: scheduleStart,
      schedule_end: scheduleEnd,
    });
    setIsSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Menu created. Now add categories and items.");
    router.push(`/dashboard/menu/${res.menuId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="menuName">Menu name *</Label>
            <Input
              id="menuName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="All-Day Dining Menu"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="menuType">Menu type *</Label>
            <select
              id="menuType"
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
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="menuDesc">Description</Label>
          <textarea
            id="menuDesc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Curated dishes available across lunch and dinner..."
            className="w-full rounded-lg border border-input bg-surface p-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Availability start time</Label>
            <Input
              type="time"
              value={scheduleStart}
              onChange={(e) => setScheduleStart(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Availability end time</Label>
            <Input
              type="time"
              value={scheduleEnd}
              onChange={(e) => setScheduleEnd(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Assign to Outlets</Label>
          {outlets.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No outlets created yet. You can assign outlets later.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {outlets.map((o) => {
                const checked = selectedOutlets.includes(o.id);
                return (
                  <label
                    key={o.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) =>
                        setSelectedOutlets((prev) =>
                          v
                            ? [...prev, o.id]
                            : prev.filter((id) => id !== o.id)
                        )
                      }
                    />
                    <span className="font-medium">{o.name}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button asChild variant="outline">
          <Link href="/dashboard/menu">
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </Link>
        </Button>

        <Button
          type="submit"
          loading={isSubmitting}
          loadingText="Creating menu..."
          className="bg-[#2563EB] text-white"
        >
          <Plus className="h-4 w-4" />
          Create Menu
        </Button>
      </div>
    </form>
  );
}
