import {
  Activity,
  Building2,
  ChefHat,
  LayoutDashboard,
  LayoutGrid,
  ShieldCheck,
  Store,
} from "lucide-react";

const SIDEBAR_ITEMS = [
  { icon: LayoutDashboard, label: "Overview", active: true },
  { icon: Store, label: "Outlets", active: false },
  { icon: LayoutGrid, label: "Floor", active: false },
  { icon: ChefHat, label: "Kitchen", active: false },
  { icon: ShieldCheck, label: "Roles", active: false },
] as const;

const OUTLETS = [
  {
    name: "The Courtyard · Main Dining",
    meta: "Ground Floor · 14 tables active",
    status: "Active",
    active: true,
  },
  {
    name: "Neelam Rooftop Lounge",
    meta: "Floor 12 · 6 staff on shift",
    status: "Active",
    active: true,
  },
  {
    name: "Banyan Grill & Bar",
    meta: "Poolside · Pending setup",
    status: "Setup",
    active: false,
  },
] as const;

export function HeroShowcase() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xl">
      <div className="flex flex-col sm:flex-row">
        {/* Dashboard Sidebar Navigation */}
        <aside className="hidden w-40 shrink-0 border-r border-[#E5E7EB] bg-[#F8FAFC] p-4 sm:flex sm:flex-col sm:justify-between">
          <div>
            <div className="flex items-center gap-2 px-2 pb-4 border-b border-[#E5E7EB]">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E62E4D] text-[11px] font-bold text-white">
                W
              </span>
              <span className="text-xs font-bold text-[#111827]">Weblyfy OS</span>
            </div>
            <nav className="mt-3 space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={
                      item.active
                        ? "flex items-center gap-2 rounded-lg bg-[#FFF1F3] px-2.5 py-2 text-xs font-semibold text-[#E62E4D]"
                        : "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#64748B]"
                    }
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </nav>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-2.5 text-[11px]">
            <p className="font-semibold text-[#111827]">Unified Platform</p>
            <p className="text-[#64748B]">Lite &amp; Pro Ready</p>
          </div>
        </aside>

        {/* Main Preview */}
        <div className="flex-1 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#E62E4D]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#111827]">
                Live Operations Console
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              <Activity className="h-3 w-3" aria-hidden="true" /> Live Sync
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <p className="text-[11px] text-[#64748B]">Orders Today</p>
              <p className="mt-1 text-lg font-bold text-[#111827]">148</p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <p className="text-[11px] text-[#64748B]">Active Tables</p>
              <p className="mt-1 text-lg font-bold text-[#E62E4D]">20 / 24</p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <p className="text-[11px] text-[#64748B]">Avg Prep</p>
              <p className="mt-1 text-lg font-bold text-[#111827]">12m</p>
            </div>
          </div>

          <div className="space-y-2">
            {OUTLETS.map((o) => (
              <div
                key={o.name}
                className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-[#111827]">{o.name}</p>
                  <p className="text-[11px] text-[#64748B]">{o.meta}</p>
                </div>
                <span
                  className={
                    o.active
                      ? "rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                      : "rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700"
                  }
                >
                  {o.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
