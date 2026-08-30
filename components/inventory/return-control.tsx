"use client";

import { useState, useTransition } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { returnItem } from "@/lib/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ReturnControl({ itemId, max, holderId, onComplete }: { itemId: string; max: number; holderId?: string; onComplete?(): void }) {
  const [quantity, setQuantity] = useState(max);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div>
      <div className="flex gap-2">
        <Input className="w-20" aria-label="Return quantity" type="number" min={1} max={max} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} />
        <Button variant="secondary" disabled={pending || quantity < 1 || quantity > max} onClick={() => startTransition(async () => { const result = await returnItem(itemId, quantity, holderId); if (!result.ok) setError(result.error); else onComplete?.(); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}Return</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-[var(--danger)]">{error}</p>}
    </div>
  );
}
