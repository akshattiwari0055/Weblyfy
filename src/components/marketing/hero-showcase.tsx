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
    <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121219] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.7)]">
      <div className="flex flex-col sm:flex-row">
        {/* Dashboard Sidebar Navigation */}
        <aside
          aria-label="Preview navigation"
          className="hidden w-[136px] shrink-0 flex-col justify-between border-r border-white/[0.07] bg-[#0E0E14] p-3.5 sm:flex"
        >
          <div className="space-y-1">
            <div className="mb-3 flex items-center gap-2 px-2 py-1">
              <Building2
                className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]"
                aria-hidden="true"
              />
              <span className="truncate text-[11px] font-semibold tracking-tight text-zinc-200">
                Workspace
              </span>
            </div>
            {SIDEBAR_ITEMS.map(({ icon: Icon, label, active }) => (
              <div
                key={label}
                className={
                  active
                    ? "flex items-center gap-2 rounded-lg bg-[#E62E4D]/12 px-2.5 py-2 text-[11px] font-medium text-[#FB7185]"
                    : "flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-medium text-zinc-400"
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/[0.07] pt-3 px-2">
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Access
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-zinc-300">
              Hotel Owner
            </p>
          </div>
        </aside>

        {/* Main Dashboard Panel */}
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-2.5 border-b border-white/[0.07] pb-3.5 sm:gap-3 sm:pb-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[#F4F4F6] sm:text-sm">
                Malabar Hospitality Group
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Activity
                  className="h-3 w-3 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span className="truncate">All systems operational</span>
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-400 sm:px-2.5">
              VERIFIED
            </span>
          </div>

          {/* Metrics Row: Outlets, Roles, Isolation */}
          <div className="mt-4 grid grid-cols-3 gap-2 tabular-nums sm:gap-2.5">
            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#17171F] p-2.5 sm:p-3">
              <p className="truncate text-[10px] font-medium text-zinc-400 sm:text-[11px]">
                Outlets
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-[#F4F4F6] sm:text-lg">
                04
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#17171F] p-2.5 sm:p-3">
              <p className="truncate text-[10px] font-medium text-zinc-400 sm:text-[11px]">
                Roles
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-[#F4F4F6] sm:text-lg">
                08
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-[#E62E4D]/25 bg-[#1F1319] p-2.5 sm:p-3">
              <p className="truncate text-[10px] font-medium text-rose-200/80 sm:text-[11px]">
                Isolation
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-[#FB7185] sm:text-lg">
                RLS
              </p>
            </div>
          </div>

          {/* Service Capacity Bar */}
          <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#17171F] px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">Service capacity</span>
              <span className="font-mono font-medium text-zinc-200 tabular-nums">
                78% active
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full w-[78%] rounded-full bg-[#E62E4D]" />
            </div>
          </div>

          {/* Outlet Status Section */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                Outlet Status
              </p>
              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                2 Active · 1 Setup
              </span>
            </div>

            <div className="space-y-2">
              {OUTLETS.map((outlet) => (
                <div
                  key={outlet.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#17171F] px-3.5 py-2.5 transition-colors hover:border-white/[0.14]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#F4F4F6]">
                      {outlet.name}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">
                      {outlet.meta}
                    </p>
                  </div>
                  <span
                    className={
                      outlet.active
                        ? "shrink-0 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400"
                        : "shrink-0 rounded-md border border-[#E62E4D]/25 bg-[#E62E4D]/10 px-2 py-0.5 text-[10px] font-medium text-[#FB7185]"
                    }
                  >
                    {outlet.status}
                  </span>
                </div>
              ))}
            </div>
            {/* Mobile compact section bar */}
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 sm:hidden">
              <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Access · Hotel Owner
              </span>
              <span className="font-mono text-[10px] text-rose-300">
                5 Modules
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

