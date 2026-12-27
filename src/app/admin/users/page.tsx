import type { Metadata } from "next";
import { UsersTable } from "@/components/admin/users-table";
import { getAdminUsers } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Users",
};

export default async function AdminUsersPage() {
  const users = await getAdminUsers();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Platform Users
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect registered accounts, organisation memberships, and account
          statuses.
        </p>
      </div>

      <UsersTable users={users} />
    </div>
  );
}
