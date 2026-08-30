import { cn } from "@/lib/utils";

export function CoverPattern({ variant = "contour", className }: { variant?: "contour" | "dots"; className?: string }) {
  return <span aria-hidden className={cn(variant === "dots" ? "cover-dots" : "cover-pattern", className)} />;
}
