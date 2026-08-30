import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ProjectTask } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type CoverTone = "paper" | "ink" | "mist";

const coverTones: CoverTone[] = ["paper", "ink", "mist"];

export function coverToneFromId(id: string): CoverTone {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return coverTones[hash % coverTones.length];
}

export const coverToneClasses: Record<CoverTone, string> = {
  paper: "bg-[var(--paper)] text-[var(--paper-foreground)]",
  ink: "bg-[var(--ink)] text-[var(--ink-foreground)] [--border:rgba(248,243,228,0.14)] [--muted:rgba(248,243,228,0.62)] [--muted-surface:rgba(248,243,228,0.12)]",
  mist: "bg-[var(--mist)] text-[var(--mist-foreground)]",
};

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
