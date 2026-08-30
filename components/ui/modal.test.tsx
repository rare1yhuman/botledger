import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Modal } from "@/components/ui/modal";

afterEach(cleanup);

describe("Modal", () => {
  it("uses the fullscreen mobile presentation when requested", () => {
    render(<Modal open onClose={() => undefined} title="Part details" mobileMode="fullscreen"><p>Battery data</p></Modal>);
    const dialog = screen.getByRole("dialog", { name: "Part details" });
    expect(dialog).toHaveClass("h-[100dvh]", "sm:rounded-[28px]");
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByText("Battery data")).toBeInTheDocument();
  });

  it("exposes a working close control", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="Edit item"><p>Form</p></Modal>);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
