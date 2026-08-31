import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ProjectTask } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateProgress(tasks: Pick<ProjectTask, "status" | "archived_at">[]): number {
  const activeTasks = tasks.filter((task) => !task.archived_at);
  if (activeTasks.length === 0) return 0;
  const completed = activeTasks.filter((task) => task.status === "done").length;
  return Math.round((completed / activeTasks.length) * 100);
}

export function remainingTaskCount(tasks: Pick<ProjectTask, "status" | "archived_at">[]): number {
  return tasks.filter((task) => !task.archived_at && task.status !== "done").length;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatRelativeTime(value: string): string {
  const diff = new Date(value).getTime() - Date.now();
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const minutes = Math.round(diff / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  return formatter.format(Math.round(hours / 24), "day");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function isLowStock(item: { available_quantity: number; low_stock_threshold: number }): boolean {
  return item.available_quantity <= item.low_stock_threshold;
}

export function stockUrgencyRank(item: { is_archived?: boolean; available_quantity: number; low_stock_threshold: number }): number {
  if (item.is_archived) return 3;
  if (item.available_quantity === 0) return 0;
  if (isLowStock(item)) return 1;
  return 2;
}
