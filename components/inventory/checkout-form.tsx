"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { checkoutItems } from "@/lib/actions/inventory";
import type { InventoryItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

interface Line { itemId: string; quantity: number }

export function CheckoutForm({ items, onComplete }: { items: InventoryItem[]; onComplete(): void }) {
  const [lines, setLines] = useState<Line[]>([{ itemId: "", quantity: 1 }]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const availableItems = items.filter((item) => !item.is_archived && item.available_quantity > 0);

  function updateLine(index: number, patch: Partial<Line>) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  }

  function submit() {
    setError(undefined);
    startTransition(async () => {
      const result = await checkoutItems(lines);
      if (!result.ok) setError(result.error);
      else onComplete();
    });
  }

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{error}</p>}
      <div className="space-y-3">
        {lines.map((line, index) => {
          const selected = items.find((item) => item.id === line.itemId);
          return (
            <div key={index} className="rounded-2xl border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-3">
                <div><Label htmlFor={`checkout-item-${index}`}>Item</Label><Select id={`checkout-item-${index}`} value={line.itemId} onChange={(event) => updateLine(index, { itemId: event.target.value })}><option value="">Choose an item</option>{availableItems.map((item) => <option key={item.id} value={item.id} disabled={lines.some((other, otherIndex) => otherIndex !== index && other.itemId === item.id)}>{item.name} · {item.available_quantity} available</option>)}</Select></div>
                <div><Label htmlFor={`checkout-quantity-${index}`}>Quantity</Label><Input id={`checkout-quantity-${index}`} type="number" min={1} max={selected?.available_quantity} value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })} /></div>
              </div>
              {lines.length > 1 && <button type="button" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--danger)]" onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}><Trash2 className="h-3.5 w-3.5" />Remove row</button>}
            </div>
          );
        })}
      </div>
      <Button variant="secondary" className="w-full" onClick={() => setLines((current) => [...current, { itemId: "", quantity: 1 }])} disabled={lines.length >= Math.min(25, availableItems.length)}><Plus className="h-4 w-4" />Add another item</Button>
      <div className="rounded-xl bg-[var(--primary-soft)] p-3 text-sm text-[var(--primary)]">All selected items are checked out together. If one is unavailable, nothing changes.</div>
      <Button className="w-full" onClick={submit} disabled={pending || lines.some((line) => !line.itemId || line.quantity < 1)}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Confirm checkout</Button>
    </div>
  );
}
