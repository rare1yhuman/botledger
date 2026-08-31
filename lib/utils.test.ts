import { describe, expect, it } from "vitest";
import { calculateProgress, isLowStock, remainingTaskCount, stockUrgencyRank } from "@/lib/utils";
import type { ProjectTask } from "@/lib/types";

const task = (status: ProjectTask["status"], archived_at: string | null = null) => ({ status, archived_at });

describe("project progress", () => {
  it("returns zero when a project has no tasks", () => {
    expect(calculateProgress([])).toBe(0);
    expect(remainingTaskCount([])).toBe(0);
  });

  it("rounds completion and excludes archived tasks", () => {
    const tasks = [task("done"), task("in_progress"), task("todo"), task("todo", "2026-08-01")];
    expect(calculateProgress(tasks)).toBe(33);
    expect(remainingTaskCount(tasks)).toBe(2);
  });

  it("reaches 100 percent when every active task is done", () => {
    expect(calculateProgress([task("done"), task("done")])).toBe(100);
  });
});

describe("inventory alerts", () => {
  it("marks stock at or below the threshold as low", () => {
    expect(isLowStock({ available_quantity: 2, low_stock_threshold: 2 })).toBe(true);
    expect(isLowStock({ available_quantity: 3, low_stock_threshold: 2 })).toBe(false);
  });

  it("puts out and low stock before ready and archived items", () => {
    const threshold = 1;
    expect([
      stockUrgencyRank({ available_quantity: 4, low_stock_threshold: threshold }),
      stockUrgencyRank({ available_quantity: 0, low_stock_threshold: threshold }),
      stockUrgencyRank({ available_quantity: 1, low_stock_threshold: threshold }),
      stockUrgencyRank({ available_quantity: 2, low_stock_threshold: threshold, is_archived: true }),
    ].sort()).toEqual([0, 1, 2, 3]);
  });
});
