import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-center">
      <Link href="/" className="mb-8 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <WeblyfyLogo size="md" />
      </Link>

      <div className="max-w-md space-y-4 rounded-2xl border border-border bg-surface p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
          404 · Page Not Found
        </p>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-muted-foreground">
          The link may have moved or you may not have access to this workspace
          route.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button asChild size="sm">
            <Link href="/overview">Go to dashboard</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
