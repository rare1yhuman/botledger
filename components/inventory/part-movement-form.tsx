"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, MoveRight } from "lucide-react";
import { moveInventoryPart } from "@/lib/actions/inventory";
import type { InventoryLocation, MovementItem, RobotOption, UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

export interface MovementSource extends InventoryLocation {
  type: "stock" | "member" | "robot";
  label: string;
}

export interface FixedMovementItem {
  id: string;
  name: string;
  max: number;
}

export interface FixedMovementDestination extends InventoryLocation {
  label: string;
}

export function PartMovementForm({
  source,
  item,
  destination,
  items,
  robots,
  currentUserId,
  role,
  onComplete,
}: {
  source: MovementSource;
  item?: FixedMovementItem;
  destination?: FixedMovementDestination;
  items: MovementItem[];
  robots: RobotOption[];
  currentUserId: string;
  role: UserRole;
  onComplete(message: string): void;
}) {
  const [itemId, setItemId] = useState(item?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [destinationType, setDestinationType] = useState(destination?.type ?? "");
  const [robotId, setRobotId] = useState(destination?.type === "robot" ? destination.id ?? "" : "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const selectedItem = item ?? items.find((candidate) => candidate.id === itemId);
  const max = item?.max ?? (selectedItem && "availableQuantity" in selectedItem ? selectedItem.availableQuantity : 0);
  const availableRobots = useMemo(() => robots.filter((robot) => robot.id !== source.id), [robots, source.id]);

  const destinations = [
    ...(source.type !== "stock" ? [{ value: "stock", label: "Stock" }] : []),
    ...(source.type !== "member" ? [{ value: "member", label: "With me" }] : []),
    { value: "robot", label: source.type === "robot" ? "Another robot" : "A robot" },
    ...(role === "admin" ? [{ value: "discarded", label: "Thrown away" }] : []),
  ];

  const resolvedDestination: InventoryLocation | null = destination ?? (
    destinationType === "stock" || destinationType === "discarded"
      ? { type: destinationType, id: null }
      : destinationType === "member"
        ? { type: "member", id: currentUserId }
        : destinationType === "robot" && robotId
          ? { type: "robot", id: robotId }
          : null
  );

  const destinationLabel = destination?.label
    ?? (resolvedDestination?.type === "stock" ? "Stock"
      : resolvedDestination?.type === "member" ? "With me"
        : resolvedDestination?.type === "discarded" ? "Thrown away"
          : robots.find((robot) => robot.id === resolvedDestination?.id)?.name ?? "Robot");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    if (!selectedItem || !resolvedDestination || quantity < 1 || quantity > max) {
      setError("Choose a part, quantity, and destination.");
      return;
    }
    if (resolvedDestination.type === "discarded" && !window.confirm(`Throw away ${quantity} ${selectedItem.name}? This permanently reduces total stock.`)) return;

    startTransition(async () => {
      const result = await moveInventoryPart({
        itemId: selectedItem.id,
        quantity,
        source: { type: source.type, id: source.id },
        destination: resolvedDestination,
        reason,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onComplete(`${quantity} ${selectedItem.name} moved to ${destinationLabel}.`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{error}</p>}

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg bg-[var(--muted-surface)] p-3 text-sm">
        <div><p className="text-[11px] text-muted">From</p><p className="truncate font-semibold">{source.label}</p></div>
        <MoveRight className="h-4 w-4 text-muted" />
        <div className="text-right"><p className="text-[11px] text-muted">To</p><p className="truncate font-semibold">{resolvedDestination ? destinationLabel : "Choose below"}</p></div>
      </div>

      {item ? (
        <div><Label>Part</Label><div className="flex min-h-11 items-center justify-between rounded-lg border bg-[var(--surface-raised)] px-3.5 text-sm"><span className="font-medium">{item.name}</span><span className="text-xs text-muted">{item.max} here</span></div></div>
      ) : (
        <div><Label htmlFor="movement-item">Part</Label><Select id="movement-item" value={itemId} onChange={(event) => { setItemId(event.target.value); setQuantity(1); }} required><option value="">Choose a part</option>{items.map((option) => <option key={option.id} value={option.id}>{option.name} · {option.availableQuantity} available</option>)}</Select></div>
      )}

      <div><Label htmlFor="movement-quantity">Quantity</Label><Input id="movement-quantity" type="number" min={1} max={max || undefined} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} required /></div>

      {!destination && <div><Label htmlFor="movement-destination">Move to</Label><Select id="movement-destination" value={destinationType} onChange={(event) => { setDestinationType(event.target.value as InventoryLocation["type"] | ""); setRobotId(""); }} required><option value="">Choose a destination</option>{destinations.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></div>}

      {!destination && destinationType === "robot" && <div><Label htmlFor="movement-robot">Robot</Label><Select id="movement-robot" value={robotId} onChange={(event) => setRobotId(event.target.value)} required><option value="">Choose a robot</option>{availableRobots.map((robot) => <option key={robot.id} value={robot.id}>{robot.name}</option>)}</Select>{!availableRobots.length && <p className="mt-1.5 text-xs text-muted">An admin needs to create another robot first.</p>}</div>}

      {resolvedDestination?.type === "discarded" && <div><Label htmlFor="movement-reason">Reason <span className="font-normal text-muted">(optional)</span></Label><Input id="movement-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={250} placeholder="Damaged, burnt, or no longer usable" /></div>}

      <Button type="submit" variant={resolvedDestination?.type === "discarded" ? "danger" : "primary"} className="w-full" disabled={pending || !selectedItem || !resolvedDestination || quantity < 1 || quantity > max}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{resolvedDestination?.type === "discarded" ? "Throw away" : "Move part"}</Button>
    </form>
  );
}
