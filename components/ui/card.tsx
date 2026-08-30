import * as React from "react";
import { cn } from "@/lib/utils";

export type CardTone = "surface" | "paper" | "ink" | "mist";

const tones: Record<CardTone, string> = {
  surface: "border bg-[var(--surface)] text-[var(--foreground)]",
  paper: "border-transparent bg-[var(--paper)] text-[var(--paper-foreground)]",
  ink: "border-transparent bg-[var(--ink)] text-[var(--ink-foreground)] [--border:rgba(248,243,228,0.14)] [--muted:rgba(248,243,228,0.62)] [--muted-surface:rgba(248,243,228,0.12)] [--primary:#f8f3e4] [--primary-soft:rgba(248,243,228,0.13)]",
  mist: "border-transparent bg-[var(--mist)] text-[var(--mist-foreground)]",
};

export function Card({ className, tone = "surface", ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: CardTone }) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-[24px]", tones[tone], className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("relative z-[1] flex items-start justify-between gap-4 px-5 pt-5", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("relative z-[1] p-5", className)} {...props} />;
}
