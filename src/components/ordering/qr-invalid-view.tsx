import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Button } from "@/components/ui/button";

export function QrInvalidView({
  title = "QR Code Unavailable",
  message = "This table QR code has been revoked, is inactive, or could not be found. Please ask your server for assistance.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-tint px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-xs space-y-5">
        <div className="flex justify-center">
          <WeblyfyLogo size="sm" />
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/">Return to Weblyfy</Link>
        </Button>
      </div>
    </div>
  );
}
