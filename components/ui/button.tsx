import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "ghost" | "danger" | "inverse";

export function buttonClass({
  variant = "primary",
  size = "default",
  className,
}: {
  variant?: ButtonVariant;
  size?: "default" | "sm" | "icon";
  className?: string;
} = {}) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg font-semibold transition-[background-color,color,border-color,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    size === "default" && "px-4 py-2.5 text-sm",
    size === "sm" && "min-h-9 px-3 py-1.5 text-sm",
    size === "icon" && "h-11 w-11 p-0",
    variant === "primary" && "border border-transparent bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)]",
    variant === "secondary" && "border bg-[var(--action-secondary-bg)] text-[var(--action-secondary-fg)] hover:bg-[var(--action-secondary-hover)]",
    (variant === "quiet" || variant === "ghost") && "border border-transparent text-[var(--muted)] hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]",
    variant === "danger" && "border border-transparent bg-[var(--danger-strong)] text-[var(--danger-foreground)] hover:bg-[var(--danger)]",
    variant === "inverse" && "border border-transparent bg-[var(--action-inverse-bg)] text-[var(--action-inverse-fg)] hover:bg-[var(--action-inverse-hover)]",
    className,
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "default" | "sm" | "icon";
}

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}
