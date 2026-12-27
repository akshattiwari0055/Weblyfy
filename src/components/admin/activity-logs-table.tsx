"use client";

import * as React from "react";
import { Activity, ChevronLeft, ChevronRight, Code2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PlatformActivityLog } from "@/types/database";

interface ActivityLogsTableProps {
  logs: PlatformActivityLog[];
}

const PAGE_SIZE = 15;

export function ActivityLogsTable({ logs }: ActivityLogsTableProps) {
  const [page, setPage] = React.useState(1);
  const [selectedLog, setSelectedLog] =
    React.useState<PlatformActivityLog | null>(null);

  if (logs.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No audit events recorded yet"
        description="Events such as restaurant registrations, application reviews, user suspensions, and settings updates will appear here."
      />
    );
  }

  const totalPages = Math.max(Math.ceil(logs.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages);
  const paginated = logs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <>
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Action</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Metadata</TableHead>
              <TableHead className="text-right">Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map((log) => {
              const hasMetadata = Object.keys(log.metadata ?? {}).length > 0;
              return (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="default">{log.action}</Badge>
                  </TableCell>
                  <TableCell>{log.actor_email}</TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {log.target_label || "—"}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {log.target_type}
                      {log.target_id ? ` · ${log.target_id.slice(0, 8)}` : ""}
                    </div>
                  </TableCell>
                  <TableCell>
                    {hasMetadata ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        className="h-7 px-2 text-[11px]"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect ({Object.keys(log.metadata).length})
                      </Button>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground tabular-nums">
                    {new Date(log.created_at).toLocaleString("en-IN")}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, logs.length)} of {logs.length}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Button>
              <span className="px-2 font-mono text-[11px] tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </TableContainer>

      <Dialog
        open={Boolean(selectedLog)}
        onOpenChange={(open) => !open && setSelectedLog(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Badge variant="default">{selectedLog?.action}</Badge>
              <span>Event Metadata</span>
            </DialogTitle>
            <DialogDescription>
              {selectedLog?.actor_email} ·{" "}
              {selectedLog &&
                new Date(selectedLog.created_at).toLocaleString("en-IN")}
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-[11px] text-foreground">
              {JSON.stringify(selectedLog.metadata, null, 2)}
            </pre>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
