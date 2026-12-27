import type { Metadata } from "next";
import { CustomerMenuView } from "@/components/ordering/customer-menu-view";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { getPublicMenuByQr } from "@/services/ordering-service";

export const metadata: Metadata = {
  title: "Digital Menu",
  description: "Scan, browse, and order directly from your table.",
};

export default async function PublicTableMenuPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const payload = await getPublicMenuByQr(token);

  if (!payload) {
    return <QrInvalidView />;
  }

  return <CustomerMenuView qrToken={token} payload={payload} />;
}
