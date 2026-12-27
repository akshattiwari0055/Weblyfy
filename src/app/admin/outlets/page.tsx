import type { Metadata } from "next";
import { Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAdminOutlets } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Outlets",
};

export default async function AdminOutletsPage() {
  const outlets = await getAdminOutlets();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Platform Outlets"
        description="All restaurant outlets across independent venues and hotel groups."
      />

      {outlets.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No outlets registered yet"
          description="Outlets created by approved organisations will appear here."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Outlet</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Timezone</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outlets.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">
                    <div>{o.name}</div>
                    <div className="font-mono text-[11px] font-normal text-muted-foreground">
                      /{o.slug}
                    </div>
                  </TableCell>
                  <TableCell>{o.organisation?.name ?? "Unknown"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {[o.city, o.state, o.country].filter(Boolean).join(", ") ||
                      "—"}
                  </TableCell>
                  <TableCell className="font-mono text-muted-foreground">
                    {o.timezone}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        o.status === "active"
                          ? "success"
                          : o.status === "setup"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {o.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
