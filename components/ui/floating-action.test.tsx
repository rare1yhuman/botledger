import { fireEvent, render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { FloatingAction } from "@/components/ui/floating-action";

describe("FloatingAction", () => {
  it("renders a labeled destination", () => {
    render(<FloatingAction href="/projects" icon={Plus} label="New project" />);
    expect(screen.getByRole("link", { name: "New project" })).toHaveAttribute("href", "/projects");
  });

  it("runs an in-page action", () => {
    const onClick = vi.fn();
    render(<FloatingAction icon={Plus} label="Add task" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
