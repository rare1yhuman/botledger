"use client";

import { useActionState, useEffect } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { saveInventoryItem, type InventoryFormState } from "@/lib/actions/inventory";
import { INVENTORY_CATEGORIES, isInventoryCategory } from "@/lib/inventory-categories";
import type { InventoryCatalogItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

const initialState: InventoryFormState = { ok: false };

export function InventoryItemForm({ item, onSaved }: { item?: InventoryCatalogItem; onSaved(): void }) {
  const [state, action, pending] = useActionState(saveInventoryItem, initialState);
  const selectedCategory = isInventoryCategory(item?.category) ? item.category : "";
  useEffect(() => { if (state.ok) onSaved(); }, [state.ok, onSaved]);
  return (
    <form action={action} className="space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      {state.error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{state.error}</p>}
      <div><Label htmlFor="item-name">Item name</Label><Input id="item-name" name="name" defaultValue={item?.name} placeholder="LiPo Battery 4S" required /></div>
      <div>
        <Label htmlFor="item-category">Category</Label>
        <Select id="item-category" name="category" defaultValue={selectedCategory} required>
          <option value="" disabled>Choose a category</option>
          {INVENTORY_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
        </Select>
        {item?.category && !selectedCategory && <p className="mt-1.5 text-xs text-[var(--warning)]">Choose a supported category to replace “{item.category}”.</p>}
      </div>
      <div>
        <Label htmlFor="item-image">Part photo <span className="font-normal text-muted">(optional)</span></Label>
        {item?.image_url && <div className="relative mb-3 h-36 overflow-hidden rounded-xl border bg-[var(--muted-surface)]"><Image src={item.image_url} alt={`Current photo of ${item.name}`} fill sizes="(max-width: 640px) 90vw, 560px" className="object-contain" /></div>}
        <Input id="item-image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" />
        <p className="mt-1.5 text-xs text-muted">JPG, PNG, WebP, or AVIF · maximum 2 MB</p>
        {item?.image_path && <label className="mt-3 flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="removeImage" className="h-4 w-4 rounded border" />Remove the current photo</label>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="item-total">Total quantity</Label><Input id="item-total" name="totalQuantity" type="number" min={0} step={1} defaultValue={item?.total_quantity ?? 0} required /></div>
        <div><Label htmlFor="item-alert">Low-stock alert at</Label><Input id="item-alert" name="lowStockThreshold" type="number" min={0} step={1} defaultValue={item?.low_stock_threshold ?? 0} required /></div>
      </div>
      {item && <div><Label htmlFor="item-reason">Adjustment reason</Label><Input id="item-reason" name="adjustmentReason" placeholder="Required when changing total stock" /></div>}
      <div><Label htmlFor="item-notes">Notes</Label><Textarea id="item-notes" name="notes" defaultValue={item?.notes ?? ""} placeholder="Specifications, handling notes, or compatible robots…" /></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{item ? "Save item" : "Add to inventory"}</Button>
    </form>
  );
}
