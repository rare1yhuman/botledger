"use client";

import { useState } from "react";
import { MoveRight, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { MovementItem, RobotOption, UserRole } from "@/lib/types";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { FixedMovementDestination, FixedMovementItem, MovementSource, PartMovementForm } from "@/components/inventory/part-movement-form";

export function PartMovementButton({
  source,
  item,
  destination,
  items,
  robots,
  currentUserId,
  role,
  label = "Move",
  title = "Move part",
  description = "Choose where the part is now.",
  variant = "secondary",
  add = false,
}: {
  source: MovementSource;
  item?: FixedMovementItem;
  destination?: FixedMovementDestination;
  items: MovementItem[];
  robots: RobotOption[];
  currentUserId: string;
  role: UserRole;
  label?: string;
  title?: string;
  description?: string;
  variant?: ButtonProps["variant"];
  add?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string>();

  function completed(text: string) {
    setOpen(false);
    setMessage(text);
    router.refresh();
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>{add ? <Plus className="h-4 w-4" /> : <MoveRight className="h-4 w-4" />}{label}</Button>
      {message && <span role="status" className="sr-only">{message}</span>}
      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description}>
        {open && <PartMovementForm source={source} item={item} destination={destination} items={items} robots={robots} currentUserId={currentUserId} role={role} onComplete={completed} />}
      </Modal>
    </>
  );
}
