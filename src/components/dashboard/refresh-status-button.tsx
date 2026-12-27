"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RefreshStatusButton() {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  function handleRefresh() {
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      onClick={handleRefresh}
      loading={isPending}
      loadingText="Checking..."
    >
      <RefreshCw className="h-4 w-4" aria-hidden="true" />
      Check status
    </Button>
  );
}
