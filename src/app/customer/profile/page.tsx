import type { Metadata } from "next";
import { CustomerShell } from "@/components/customer-portal/customer-shell";
import { requireAuthContext } from "@/lib/auth/session";
import { getCustomerPortalData } from "@/services/engagement-service";
import { updateCustomerConsentAction } from "@/services/engagement-actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Customer Preferences",
};

export default async function CustomerProfilePage() {
  const ctx = await requireAuthContext();
  const data = await getCustomerPortalData(ctx.userId);
  const name = ctx.profile?.full_name || ctx.email.split("@")[0] || "Guest";

  return (
    <CustomerShell name={name}>
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6 space-y-4">
        <h1 className="text-xl font-bold">Communication Preferences</h1>
        <p className="text-xs text-muted-foreground">{ctx.email}</p>

        {data?.customer ? (
          <form
            action={async () => {
              "use server";
              await updateCustomerConsentAction(
                data.customer!.id,
                !data.customer!.marketing_consent
              );
            }}
            className="space-y-4 border-t border-border pt-4"
          >
            <p className="text-sm">
              Marketing consent status:{" "}
              <strong>
                {data.customer.marketing_consent ? "Opted In" : "Opted Out"}
              </strong>
            </p>
            <Button type="submit" variant="outline" size="sm">
              {data.customer.marketing_consent
                ? "Withdraw Marketing Consent (Opt Out)"
                : "Opt Into Rewards & Offers"}
            </Button>
          </form>
        ) : (
          <p className="text-xs text-muted-foreground">
            Your preferences will appear once linked to a restaurant customer
            record.
          </p>
        )}
      </div>
    </CustomerShell>
  );
}
