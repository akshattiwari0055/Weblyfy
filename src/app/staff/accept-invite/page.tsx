import type { Metadata } from "next";
import { AcceptInviteView } from "@/components/staff-portal/accept-invite-view";
import { requireAuthContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Accept Staff Invitation",
};

export default async function StaffAcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  await requireAuthContext();
  const sp = await searchParams;
  return <AcceptInviteView token={sp.token ?? ""} />;
}
