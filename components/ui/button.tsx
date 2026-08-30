import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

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
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,color,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    size === "default" && "px-4 py-2.5 text-sm",
    size === "sm" && "min-h-9 px-3 py-1.5 text-sm",
    size === "icon" && "h-11 w-11 p-0",
    variant === "primary" && "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-strong)]",
    variant === "secondary" && "border bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted-surface)]",
    variant === "ghost" && "text-[var(--muted)] hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]",
    variant === "danger" && "bg-[var(--danger-soft)] text-[var(--danger)] hover:brightness-95",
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
