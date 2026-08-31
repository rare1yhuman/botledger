import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PartMovementForm } from "@/components/inventory/part-movement-form";

vi.mock("@/lib/actions/inventory", () => ({ moveInventoryPart: vi.fn() }));

const items = [{ id: "8095d42b-a5de-4e21-a59d-f903553e8fa8", name: "Nano", availableQuantity: 3 }];
const robots = [{ id: "60639b2c-4192-439c-b561-dc4ac5b49528", name: "Firefly", status: "active" as const }];
const userId = "f7c0fa44-2f02-40f0-8fc4-8612667773a0";

afterEach(cleanup);

describe("PartMovementForm", () => {
  it("keeps the member stock flow short and hides disposal", () => {
    render(<PartMovementForm source={{ type: "stock", id: null, label: "Stock" }} items={items} robots={robots} currentUserId={userId} role="member" onComplete={vi.fn()} />);
    expect(screen.getByLabelText("Part")).toBeVisible();
    expect(screen.getByLabelText("Quantity")).toBeVisible();
    const destination = screen.getByLabelText("Move to");
    expect(destination).toHaveTextContent("With me");
    expect(destination).toHaveTextContent("A robot");
    expect(destination).not.toHaveTextContent("Thrown away");
    expect(screen.queryByLabelText("Robot")).not.toBeInTheDocument();
    fireEvent.change(destination, { target: { value: "robot" } });
    expect(screen.getByLabelText("Robot")).toHaveTextContent("Firefly");
  });

  it("shows permanent disposal only to admins", () => {
    render(<PartMovementForm source={{ type: "member", id: userId, label: "With me" }} item={{ id: items[0].id, name: items[0].name, max: 2 }} items={items} robots={robots} currentUserId={userId} role="admin" onComplete={vi.fn()} />);
    const destination = screen.getByLabelText("Move to");
    expect(destination).toHaveTextContent("Stock");
    expect(destination).toHaveTextContent("A robot");
    expect(destination).toHaveTextContent("Thrown away");
    fireEvent.change(destination, { target: { value: "discarded" } });
    expect(screen.getByLabelText(/Reason/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Throw away" })).toBeVisible();
  });
});
