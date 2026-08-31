"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArrowLeft, Bot, Boxes, Clock3, History, MapPinned, Pencil, UserRound } from "lucide-react";
import type { InventoryItemWorkspace, MovementItem, RobotOption, UserRole } from "@/lib/types";
import { archiveInventoryItem } from "@/lib/actions/inventory";
import { formatRelativeTime, isLowStock } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { PartMovementButton } from "@/components/inventory/part-movement-button";
import { Skeleton } from "@/components/ui/skeleton";

const InventoryItemForm = dynamic(() => import("@/components/inventory/inventory-item-form").then((module) => module.InventoryItemForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>,
});

export function InventoryItemDetail({ item, movementItems, robots, currentUserId, role }: { item: InventoryItemWorkspace; movementItems: MovementItem[]; robots: RobotOption[]; currentUserId: string; role: UserRole }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const low = isLowStock(item);
  const memberQuantity = item.holders.reduce((total, holder) => total + holder.quantity, 0);
  const robotQuantity = item.robots.reduce((total, robot) => total + robot.quantity, 0);

  return (
    <div className="space-y-5">
      <Link href="/inventory" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--foreground)]"><ArrowLeft className="h-4 w-4" />Back to Stock</Link>

      {error && <p role="alert" className="rounded-lg bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{error}</p>}
      <section className="section-panel">
        <div className="grid md:grid-cols-[300px_minmax(0,1fr)]">
          <div className="relative flex min-h-64 overflow-hidden bg-[var(--muted-surface)] md:min-h-[340px]">
            {item.image_url ? <Image src={item.image_url} alt={item.name} fill sizes="(max-width: 768px) 100vw, 300px" className="object-cover" priority /> : <Boxes className="m-auto h-10 w-10 text-muted" />}
          </div>
          <div className="flex flex-col p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2"><Badge tone={item.is_archived ? "neutral" : item.available_quantity === 0 ? "danger" : low ? "warning" : "success"}>{item.is_archived ? "Archived" : item.available_quantity === 0 ? "Out of stock" : low ? "Low stock" : "Available"}</Badge>{item.category && <Badge>{item.category}</Badge>}</div>
            <h1 className="mt-4 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">{item.name}</h1>
            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-lg bg-[var(--muted-surface)] p-4"><p className="text-xs text-muted">Available now</p><p className="mt-1 text-2xl font-bold tabular-nums">{item.available_quantity} of {item.total_quantity}</p></div>
              <div className="rounded-lg bg-[var(--muted-surface)] p-4"><p className="text-xs text-muted">With members</p><p className="mt-1 text-2xl font-bold tabular-nums">{memberQuantity}</p></div>
              <div className="rounded-lg bg-[var(--muted-surface)] p-4"><p className="text-xs text-muted">On robots</p><p className="mt-1 text-2xl font-bold tabular-nums">{robotQuantity}</p></div>
            </div>
            {item.discardedQuantity > 0 && <p className="mt-3 text-xs text-muted">{item.discardedQuantity} unit{item.discardedQuantity === 1 ? "" : "s"} thrown away in total</p>}
            {item.notes && <p className="mt-5 text-sm leading-6 text-muted">{item.notes}</p>}
            <div className="mt-auto flex flex-wrap gap-2 pt-6">{item.available_quantity > 0 && !item.is_archived && <PartMovementButton source={{ type: "stock", id: null, label: "Stock" }} item={{ id: item.id, name: item.name, max: item.available_quantity }} items={movementItems} robots={robots} currentUserId={currentUserId} role={role} variant="primary" />}{role === "admin" && <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit</Button>}{role === "admin" && !item.is_archived && <Button variant="danger" disabled={pending} onClick={() => { if (!window.confirm(`Archive ${item.name}?`)) return; startTransition(async () => { const result = await archiveInventoryItem(item.id); if (!result.ok) setError(result.error); else router.push("/inventory"); }); }}><Archive className="h-4 w-4" />Archive</Button>}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="section-panel">
          <div className="section-heading"><div><h2 className="font-bold">Part locations</h2><p className="mt-0.5 text-xs text-muted">Members and robots using this part</p></div><MapPinned className="h-5 w-5 text-muted" /></div>
          <div className="simple-list">
            {item.holders.map((holder) => (
              <div key={`member-${holder.userId}`} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><UserRound className="h-4 w-4 text-muted" /><div><p className="text-sm font-semibold">{holder.displayName}</p><p className="mt-0.5 text-xs text-muted">{holder.quantity} with member</p></div></div>{(holder.userId === currentUserId || role === "admin") && <PartMovementButton source={{ type: "member", id: holder.userId, label: holder.displayName }} item={{ id: item.id, name: item.name, max: holder.quantity }} items={movementItems} robots={robots} currentUserId={currentUserId} role={role} />}</div>
            ))}
            {item.robots.map((robot) => (
              <div key={`robot-${robot.robotId}`} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><Link href={`/robots/${robot.robotId}`} className="flex min-w-0 items-center gap-3"><Bot className="h-4 w-4 shrink-0 text-muted" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{robot.robotName}</p><p className="mt-0.5 text-xs text-muted">{robot.quantity} on robot</p></div></Link><PartMovementButton source={{ type: "robot", id: robot.robotId, label: robot.robotName }} item={{ id: item.id, name: item.name, max: robot.quantity }} items={movementItems} robots={robots} currentUserId={currentUserId} role={role} /></div>
            ))}
            {!item.holders.length && !item.robots.length && <p className="px-5 py-6 text-sm text-muted">Every unit is currently in Stock.</p>}
          </div>
        </section>

        <section className="section-panel">
          <div className="section-heading"><div><h2 className="font-bold">Recent history</h2><p className="mt-0.5 text-xs text-muted">Latest stock movements</p></div><History className="h-5 w-5 text-muted" /></div>
          <div className="simple-list">
            {item.events.length ? item.events.map((event) => (
              <div key={event.id} className="flex gap-3 px-5 py-3.5"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><div><p className="text-sm"><span className="font-semibold">{event.eventType === "discard" ? "Thrown away" : event.eventType === "move" ? "Moved" : event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}</span> · {event.quantity} unit{event.quantity === 1 ? "" : "s"}</p><p className="mt-0.5 text-xs leading-5 text-muted">{event.sourceLabel && event.destinationLabel ? `${event.sourceLabel} → ${event.destinationLabel} · ` : ""}{event.actorName} · {formatRelativeTime(event.createdAt)}{event.reason ? ` · ${event.reason}` : ""}</p></div></div>
            )) : <p className="px-5 py-6 text-sm text-muted">No stock history yet.</p>}
          </div>
        </section>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title={`Edit ${item.name}`} description="Changes are saved to the stock history.">
        {editing && <InventoryItemForm item={item} onSaved={() => { setEditing(false); router.refresh(); }} />}
      </Modal>
    </div>
  );
}
