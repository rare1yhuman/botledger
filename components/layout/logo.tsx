import Link from "next/link";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", inverse && "text-[var(--ink-foreground)]")} aria-label="BotLedger home">
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", inverse ? "bg-[var(--paper)] text-[var(--paper-foreground)]" : "bg-[var(--foreground)] text-[var(--surface)]")}>
        <Boxes className="h-[18px] w-[18px]" aria-hidden />
      </span>
      {!compact && (
        <span>
          <span className="block text-[15px] font-bold leading-tight tracking-tight">BotLedger</span>
          <span className={cn("block text-[10px] font-medium tracking-wide", inverse ? "text-white/55" : "text-muted")}>Copycats · Grobots</span>
        </span>
      )}
    </Link>
  );
}
