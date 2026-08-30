"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose(): void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", escape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border bg-[var(--surface)] shadow-2xl sm:rounded-3xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b bg-[var(--surface)] px-5 py-4 sm:px-6">
          <div><h2 id="modal-title" className="text-lg font-extrabold">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></Button>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}
