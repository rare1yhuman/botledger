import Link from "next/link";
import { Boxes } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3" aria-label="BotLedger home">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)] text-white shadow-sm">
        <Boxes className="h-5 w-5" aria-hidden />
      </span>
      {!compact && (
        <span>
          <span className="block text-base font-extrabold leading-tight tracking-tight">BotLedger</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Autonomous Team</span>
        </span>
      )}
    </Link>
  );
}
