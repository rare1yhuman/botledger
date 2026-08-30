import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

describe("Button colors", () => {
  it("uses action tokens instead of decorative card tokens", () => {
    expect(buttonClass()).toContain("bg-[var(--action-primary-bg)]");
    expect(buttonClass()).toContain("text-[var(--action-primary-fg)]");
    expect(buttonClass()).not.toContain("bg-[var(--primary)]");
  });

  it("keeps a primary action explicit inside an ink card", () => {
    render(<Card tone="ink"><CardContent><Button>Save</Button></CardContent></Card>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveClass("bg-[var(--action-primary-bg)]", "text-[var(--action-primary-fg)]");
    expect(button.closest("div[class*='bg-[var(--ink)]']")).not.toBeNull();
  });
});
