import type { Metadata } from "next";
import { UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/ui/page-header";
import { getAdminUsers } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Users",
};

export default async function AdminUsersPage() {
  const users = await getAdminUsers();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Platform Users"
        description="Inspect registered accounts, organisation memberships, and account statuses."
      />

      <UsersTable users={users} />
    </div>
  );
}
