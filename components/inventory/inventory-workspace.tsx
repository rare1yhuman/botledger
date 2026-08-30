"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Archive, Boxes, CheckCircle2, Clock3, History, MapPin, PackagePlus, Pencil, Search, UserRound } from "lucide-react";
import type { CustodyBalance, InventoryEvent, InventoryItem, Profile, UserRole } from "@/lib/types";
import { archiveInventoryItem } from "@/lib/actions/inventory";
import { formatRelativeTime, isLowStock } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { CheckoutForm } from "@/components/inventory/checkout-form";
import { InventoryItemForm } from "@/components/inventory/inventory-item-form";
import { ReturnControl } from "@/components/inventory/return-control";

export function InventoryWorkspace({
  items,
  custody,
  events,
  profiles,
  currentUserId,
  role,
  initiallyCheckout,
}: {
  items: InventoryItem[];
  custody: CustodyBalance[];
  events: InventoryEvent[];
  profiles: Profile[];
  currentUserId: string;
  role: UserRole;
  initiallyCheckout?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [checkoutOpen, setCheckoutOpen] = useState(Boolean(initiallyCheckout));
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string>();
  const [archiving, startArchive] = useTransition();
  const selected = items.find((item) => item.id === selectedId);
  const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))) as string[];
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const filtered = useMemo(() => items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [item.name, item.sku, item.category, item.storage_location].some((value) => value?.toLowerCase().includes(query));
    return matchesQuery && (category === "all" || item.category === category);
  }), [items, search, category]);

  function completed(text: string) {
    setCheckoutOpen(false); setCreateOpen(false); setEditing(false); setMessage(text); router.refresh();
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  return (
    <>
      {message && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"><CheckCircle2 className="h-4 w-4" />{message}</div>}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items, SKU, category, location…" aria-label="Search inventory" /></div>
        <Select className="sm:w-48" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</Select>
        <Button onClick={() => setCheckoutOpen(true)}><PackagePlus className="h-4 w-4" />Check out</Button>
        {role === "admin" && <Button variant="secondary" onClick={() => setCreateOpen(true)}>Add item</Button>}
      </div>

      {filtered.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const holders = custody.filter((balance) => balance.item_id === item.id);
            const low = isLowStock(item);
            return (
              <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className="rounded-2xl border bg-[var(--surface)] p-4 text-left shadow-[var(--shadow)] transition-transform hover:-translate-y-0.5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <span className={`rounded-xl p-2.5 ${item.available_quantity === 0 ? "bg-[var(--danger-soft)] text-[var(--danger)]" : low ? "bg-[var(--warning-soft)] text-[var(--warning)]" : "bg-[var(--primary-soft)] text-[var(--primary)]"}`}><Boxes className="h-5 w-5" /></span>
                  <Badge tone={item.available_quantity === 0 ? "danger" : low ? "warning" : "success"}>{item.available_quantity === 0 ? "Out of stock" : low ? "Low stock" : "Available"}</Badge>
                </div>
                <h2 className="truncate font-extrabold">{item.name}</h2>
                <p className="mt-1 text-xs text-muted">{item.category || "Uncategorized"}{item.sku ? ` · ${item.sku}` : ""}</p>
                <div className="mt-5 flex items-end justify-between gap-4"><div><p className="text-2xl font-extrabold tabular-nums">{item.available_quantity}<span className="text-base font-semibold text-muted"> / {item.total_quantity}</span></p><p className="text-xs text-muted">units available</p></div>{holders.length > 0 && <div className="flex items-center gap-1.5 text-xs font-semibold text-muted"><UserRound className="h-4 w-4" />{holders.length} holder{holders.length === 1 ? "" : "s"}</div>}</div>
              </button>
            );
          })}
        </div>
      ) : <Card><EmptyState icon={Boxes} title="No inventory matches" description={items.length ? "Try a different search or category." : "An admin can add the first catalog item."} /></Card>}

      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Check out team items" description="Add everything you are taking in one accurate entry.">
        <CheckoutForm items={items} onComplete={() => completed("Items checked out successfully.")} />
      </Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add inventory item" description="Create a catalog entry and its starting stock.">
        <InventoryItemForm onSaved={() => completed("Inventory item added.")} />
      </Modal>

      <Modal open={Boolean(selected && !editing)} onClose={() => setSelectedId(undefined)} title={selected?.name ?? "Item details"} description={selected?.sku ?? selected?.category ?? undefined} wide>
        {selected && (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[var(--muted-surface)] p-4"><p className="text-xs font-semibold text-muted">Available</p><p className="mt-1 text-2xl font-extrabold">{selected.available_quantity}</p></div>
              <div className="rounded-xl bg-[var(--muted-surface)] p-4"><p className="text-xs font-semibold text-muted">Total owned</p><p className="mt-1 text-2xl font-extrabold">{selected.total_quantity}</p></div>
              <div className="rounded-xl bg-[var(--muted-surface)] p-4"><p className="text-xs font-semibold text-muted">Alert threshold</p><p className="mt-1 text-2xl font-extrabold">{selected.low_stock_threshold}</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border p-4"><div className="flex items-center gap-2 text-sm font-bold"><MapPin className="h-4 w-4 text-[var(--primary)]" />Storage location</div><p className="mt-2 text-sm text-muted">{selected.storage_location || "Not specified"}</p></div>
              <div className="rounded-xl border p-4"><div className="flex items-center gap-2 text-sm font-bold"><AlertTriangle className="h-4 w-4 text-[var(--primary)]" />Notes</div><p className="mt-2 text-sm text-muted">{selected.notes || "No handling notes"}</p></div>
            </div>
            <section><h3 className="mb-3 flex items-center gap-2 font-extrabold"><UserRound className="h-4 w-4" />Current holders</h3>{custody.some((balance) => balance.item_id === selected.id) ? <div className="space-y-2">{custody.filter((balance) => balance.item_id === selected.id).map((balance) => <div key={balance.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{profileMap.get(balance.user_id)?.display_name ?? "Team member"}</p><p className="text-xs text-muted">Holding {balance.quantity} unit{balance.quantity === 1 ? "" : "s"}</p></div>{(balance.user_id === currentUserId || role === "admin") && <ReturnControl itemId={selected.id} max={balance.quantity} holderId={role === "admin" ? balance.user_id : undefined} onComplete={() => completed("Return recorded.")} />}</div>)}</div> : <p className="rounded-xl bg-[var(--muted-surface)] p-4 text-sm text-muted">No units are currently checked out.</p>}</section>
            <section><h3 className="mb-3 flex items-center gap-2 font-extrabold"><History className="h-4 w-4" />Recent history</h3><div className="space-y-3">{events.filter((event) => event.item_id === selected.id).slice(0, 10).map((event) => <div key={event.id} className="flex gap-3 border-l-2 border-[var(--border)] pl-3"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><div><p className="text-sm"><span className="font-bold capitalize">{event.event_type}</span> · {event.quantity} unit{event.quantity === 1 ? "" : "s"}</p><p className="mt-0.5 text-xs text-muted">{profileMap.get(event.actor_id)?.display_name ?? "System"} · {formatRelativeTime(event.created_at)}{event.reason ? ` · ${event.reason}` : ""}</p></div></div>)}{events.every((event) => event.item_id !== selected.id) && <p className="text-sm text-muted">No history recorded.</p>}</div></section>
            {role === "admin" && <div className="flex flex-col gap-2 border-t pt-5 sm:flex-row"><Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit and adjust</Button><Button variant="danger" disabled={archiving} onClick={() => { if (!window.confirm(`Archive ${selected.name}?`)) return; startArchive(async () => { const result = await archiveInventoryItem(selected.id); if (!result.ok) setMessage(result.error); else { setSelectedId(undefined); completed("Inventory item archived."); } }); }}><Archive className="h-4 w-4" />Archive</Button></div>}
          </div>
        )}
      </Modal>
      <Modal open={Boolean(selected && editing)} onClose={() => setEditing(false)} title={`Edit ${selected?.name ?? "item"}`} description="Stock adjustments are added to the permanent history.">
        {selected && <InventoryItemForm key={selected.updated_at} item={selected} onSaved={() => { setSelectedId(undefined); completed("Inventory item updated."); }} />}
      </Modal>
    </>
  );
}
