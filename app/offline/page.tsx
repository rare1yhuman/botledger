import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { buttonClass } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--ink)] p-5 text-[var(--ink-foreground)]">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo inverse /></div>
        <Card tone="paper">
          <CardContent className="flex flex-col items-center py-10 text-center">
            <span className="mb-4 text-[var(--warning)]">
              <WifiOff className="h-7 w-7" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight">You’re offline</h1>
            <p className="mt-2 text-sm text-muted">Reconnect to keep Copycats inventory and project data accurate.</p>
            <Link href="/" className={buttonClass({ className: "mt-6" })}>Try again</Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
