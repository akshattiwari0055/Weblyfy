import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { AdminCouponsView } from "@/components/subscriptions/admin-coupons-view";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const data = await getAdminSaaSBillingData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          SaaS Promotional Coupons
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Create discount codes for Weblyfy platform subscriptions.
        </p>
      </div>

      <AdminCouponsView coupons={data.coupons} />
    </div>
  );
}
