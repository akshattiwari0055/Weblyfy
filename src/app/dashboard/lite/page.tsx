import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  Package,
  QrCode,
  Store,
} from "lucide-react";
import { LITE_BUSINESS_TYPES } from "@/constants/lite";
import { getLiteOverviewData, requireLiteDashboardContext } from "@/services/lite-service";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function LiteDashboardHomePage() {
  const ctx = await requireLiteDashboardContext();
  const org = ctx.activeOrganisation!;
  const stats = await getLiteOverviewData(org.id, ctx.activeOutlet?.id);

  const ownerFirstName =
    (ctx.profile?.full_name || ctx.email.split("@")[0] || "Owner").split(" ")[0];
  const typeLabel =
    LITE_BUSINESS_TYPES.find((t) => t.value === org.business_type)?.label ??
    "Local Business";

  const profileDone = Boolean(org.name && org.full_address && org.phone);
  const productsDone = stats.productCount > 0;
  const qrDone = stats.qrCount > 0;

  const steps = [
    {
      title: "Complete your profile",
      description: "Verify your business name, logo, cover photo, and availability.",
      done: profileDone,
      href: "/dashboard/business-page/appearance",
      icon: Store,
    },
    {
      title: "Add your first product or service",
      description:
        productsDone
          ? `${stats.productCount} item(s) added to your catalogue.`
          : "Add items with prices so customers can browse or order.",
      done: productsDone,
      href: "/dashboard/business-page/catalogue",
      icon: Package,
    },
    {
      title: "Generate your QR code",
      description:
        qrDone
          ? "Storefront QR is active and ready to print."
          : "Create a printable QR code for your counter or shop window.",
      done: qrDone,
      href: "/dashboard/business-page/qr",
      icon: QrCode,
    },
    {
      title: "View public business card",
      description: "Preview how customers see your business page and hours.",
      done: profileDone && stats.hoursConfigured,
      href: `/b/${org.slug}`,
      icon: ExternalLink,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Welcome Card */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E62E4D]">
              Weblyfy Lite • {typeLabel}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#111827]">
              Welcome, {ownerFirstName}
            </h1>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Managing <strong>{org.name}</strong>
            </p>
          </div>
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
            {org.status}
          </Badge>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Setup Progress</span>
            <span>{progressPct}% ({completedCount} of {steps.length})</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full rounded-full bg-[#E62E4D] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Action Checklist */}
      <div className="grid gap-3 sm:grid-cols-2">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <Link
              key={step.title}
              href={step.href}
              className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 transition hover:border-[#E62E4D]"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-[#FFF1F3] p-2.5 text-[#E62E4D]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    )}
                    <p className="text-sm font-semibold text-[#111827]">
                      {step.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">{step.description}</p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#94A3B8] group-hover:text-[#E62E4D]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
