"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChefHat,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  STATION_TYPE_OPTIONS,
  type KitchenMenuItemOption,
  type KitchenPreferencesRecord,
  type KitchenStationRecord,
  type KitchenStationType,
} from "@/constants/kitchen";
import {
  assignMenuItemStationAction,
  createKitchenStationAction,
  deleteKitchenStationAction,
  saveKitchenPreferencesAction,
} from "@/services/kitchen-actions";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface KitchenStationsViewProps {
  outlet: RestaurantOutlet;
  canManage: boolean;
  stations: KitchenStationRecord[];
  menuItems: KitchenMenuItemOption[];
  preferences: KitchenPreferencesRecord | null;
}

export function KitchenStationsView({
  outlet,
  canManage,
  stations,
  menuItems,
  preferences,
}: KitchenStationsViewProps) {
  const router = useRouter();

  const [stationName, setStationName] = React.useState("");
  const [stationType, setStationType] =
    React.useState<KitchenStationType>("main_kitchen");
  const [isDefault, setIsDefault] = React.useState(stations.length === 0);
  const [creating, setCreating] = React.useState(false);

  const [prepTarget, setPrepTarget] = React.useState(
    preferences?.default_prep_target_minutes ?? 15
  );
  const [urgentThreshold, setUrgentThreshold] = React.useState(
    preferences?.urgent_threshold_minutes ?? 20
  );
  const [soundEnabled, setSoundEnabled] = React.useState(
    preferences?.sound_enabled ?? true
  );
  const [soundVolume, setSoundVolume] = React.useState(
    preferences?.sound_volume ?? 80
  );
  const [playReadySound, setPlayReadySound] = React.useState(
    preferences?.play_ready_sound ?? false
  );
  const [savingPrefs, setSavingPrefs] = React.useState(false);

  async function handleCreateStation(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage || creating) return;
    setCreating(true);
    const res = await createKitchenStationAction({
      outletId: outlet.id,
      name: stationName,
      stationType,
      isDefault,
    });
    setCreating(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Kitchen station added.");
    setStationName("");
    router.refresh();
  }

  async function handleDeleteStation(stationId: string) {
    const res = await deleteKitchenStationAction(stationId, outlet.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Station removed.");
    router.refresh();
  }

  async function handleAssignItem(menuItemId: string, stationId: string) {
    const res = await assignMenuItemStationAction({
      outletId: outlet.id,
      menuItemId,
      stationId: stationId || null,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Item routing updated.");
    router.refresh();
  }

  async function handleSavePrefs(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage || savingPrefs) return;
    setSavingPrefs(true);
    const res = await saveKitchenPreferencesAction({
      outletId: outlet.id,
      defaultPrepTargetMinutes: Number(prepTarget),
      urgentThresholdMinutes: Number(urgentThreshold),
      soundEnabled,
      soundVolume: Number(soundVolume),
      playReadySound,
    });
    setSavingPrefs(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Kitchen preferences saved.");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F8FAFC] pb-12">
      <header className="border-b border-[#263244] bg-[#111827] px-4 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-[#94A3B8] hover:bg-[#182131] hover:text-white"
            >
              <Link href={`/kitchen?outlet=${outlet.id}`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Live Kitchen
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-bold">
                Kitchen Stations &amp; Preferences
              </h1>
              <p className="text-xs text-[#94A3B8]">{outlet.name}</p>
            </div>
          </div>
          {!canManage && (
            <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40">
              View Only (Managers Only)
            </Badge>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Stations List & Create */}
          <section className="rounded-2xl border border-[#263244] bg-[#111827] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-[#E62E4D]" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Kitchen Stations
              </h2>
            </div>

            {canManage && (
              <form
                onSubmit={handleCreateStation}
                className="space-y-3 rounded-xl border border-[#263244] bg-[#182131] p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="st-name" className="text-xs text-[#E2E8F0]">
                      Station Name
                    </Label>
                    <Input
                      id="st-name"
                      value={stationName}
                      onChange={(e) => setStationName(e.target.value)}
                      placeholder="E.g. Main Kitchen, Grill..."
                      required
                      className="border-[#263244] bg-[#0B0F19] text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="st-type" className="text-xs text-[#E2E8F0]">
                      Station Type
                    </Label>
                    <select
                      id="st-type"
                      value={stationType}
                      onChange={(e) =>
                        setStationType(e.target.value as KitchenStationType)
                      }
                      className="h-9 w-full rounded-md border border-[#263244] bg-[#0B0F19] px-2.5 text-sm text-white"
                    >
                      {STATION_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  Set as default fallback station for unmapped items
                </label>
                <Button
                  type="submit"
                  disabled={creating}
                  size="sm"
                  className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Station
                </Button>
              </form>
            )}

            <div className="space-y-2">
              {stations.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  No stations configured yet. All orders route to the default
                  kitchen queue.
                </p>
              ) : (
                stations.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-xl border border-[#263244] bg-[#182131] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{st.name}</span>
                        {st.is_default && (
                          <Badge className="bg-[#E62E4D]/20 text-rose-300 border border-[#E62E4D]/40 text-[10px]">
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8]">
                        {
                          STATION_TYPE_OPTIONS.find(
                            (o) => o.value === st.station_type
                          )?.label
                        }
                      </p>
                    </div>
                    {canManage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void handleDeleteStation(st.id)}
                        className="text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Timer & Sound Preferences */}
          <section className="rounded-2xl border border-[#263244] bg-[#111827] p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Timers &amp; Sound Alerts
            </h2>

            <form onSubmit={handleSavePrefs} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prep-target" className="text-xs text-[#E2E8F0]">
                    Prep Target (minutes)
                  </Label>
                  <Input
                    id="prep-target"
                    type="number"
                    min={1}
                    max={180}
                    disabled={!canManage}
                    value={prepTarget}
                    onChange={(e) => setPrepTarget(Number(e.target.value))}
                    className="border-[#263244] bg-[#0B0F19] text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="urgent-thresh" className="text-xs text-[#E2E8F0]">
                    Urgent Alert Threshold (minutes)
                  </Label>
                  <Input
                    id="urgent-thresh"
                    type="number"
                    min={1}
                    max={240}
                    disabled={!canManage}
                    value={urgentThreshold}
                    onChange={(e) => setUrgentThreshold(Number(e.target.value))}
                    className="border-[#263244] bg-[#0B0F19] text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#263244] bg-[#182131] p-4 text-xs">
                <label className="flex items-center justify-between">
                  <span>Enable New Order &amp; Urgent Sound Alerts</span>
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={soundEnabled}
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Play Optional Chime When Marked Ready</span>
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={playReadySound}
                    onChange={(e) => setPlayReadySound(e.target.checked)}
                  />
                </label>
                <div className="pt-1 space-y-1">
                  <div className="flex justify-between">
                    <span>Alert Volume</span>
                    <span className="font-mono">{soundVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    disabled={!canManage}
                    value={soundVolume}
                    onChange={(e) => setSoundVolume(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              {canManage && (
                <Button
                  type="submit"
                  disabled={savingPrefs}
                  className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  Save Preferences
                </Button>
              )}
            </form>
          </section>
        </div>

        {/* Menu Item to Station Routing */}
        <section className="rounded-2xl border border-[#263244] bg-[#111827] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Menu Item Station Routing
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Route individual dishes to specific stations. Unassigned items
              automatically use the default station.
            </p>
          </div>

          {menuItems.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">
              No menu items found for this organisation yet.
            </p>
          ) : (
            <div className="divide-y divide-[#263244] rounded-xl border border-[#263244] bg-[#182131]">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-white">{item.name}</p>
                    <p className="text-xs text-[#94A3B8]">
                      {item.category_name}
                    </p>
                  </div>
                  <select
                    disabled={!canManage || stations.length === 0}
                    value={item.assigned_station_id ?? ""}
                    onChange={(e) =>
                      void handleAssignItem(item.id, e.target.value)
                    }
                    className="h-9 rounded-md border border-[#263244] bg-[#0B0F19] px-2.5 text-xs text-white"
                  >
                    <option value="">Default Kitchen Queue</option>
                    {stations.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
