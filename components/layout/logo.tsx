import Link from "next/link";
import { Boxes } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="BotLedger home">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--foreground)] text-[var(--surface)]">
        <Boxes className="h-[18px] w-[18px]" aria-hidden />
      </span>
      {!compact && (
        <span>
          <span className="block text-[15px] font-bold leading-tight tracking-tight">BotLedger</span>
          <span className="block text-[10px] font-medium tracking-wide text-muted">Copycats · Grobots</span>
        </span>
      )}
    </Link>
  );
}
