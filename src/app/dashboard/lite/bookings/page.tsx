import { CalendarCheck } from "lucide-react";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteBookingsPage() {
  const ctx = await requireLiteDashboardContext();

  return (
    <div className="mx-auto max-w-4xl rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
      <CalendarCheck className="mx-auto h-10 w-10 text-[#E62E4D]" />
      <h1 className="text-lg font-bold text-[#111827]">
        Bookings &amp; Enquiries — {ctx.activeOrganisation?.name}
      </h1>
      <p className="mx-auto max-w-md text-sm text-[#64748B]">
        Customer appointment requests and service slot confirmations are scheduled for Weblyfy Lite Part 02.
      </p>
    </div>
  );
}
