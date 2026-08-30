import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type FloatingActionProps = {
  icon: LucideIcon;
  label: string;
  className?: string;
} & ({ href: string; onClick?: never } | { href?: never; onClick(): void });

export function FloatingAction({ icon: Icon, label, className, ...action }: FloatingActionProps) {
  const classes = cn(
    "floating-shadow fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] transition-transform active:scale-95 md:hidden",
    className,
  );
  const content = <><Icon className="h-5 w-5" aria-hidden /><span className="sr-only">{label}</span></>;

  if ("href" in action && action.href) return <Link href={action.href} className={classes} aria-label={label}>{content}</Link>;
  return <button type="button" className={classes} onClick={action.onClick} aria-label={label}>{content}</button>;
}
