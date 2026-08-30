"use client";

import { useEffect, useId } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  mobileMode = "sheet",
}: {
  open: boolean;
  onClose(): void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
  mobileMode?: "sheet" | "fullscreen";
}) {
  const titleId = useId();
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby={titleId} className={`${mobileMode === "fullscreen" ? "h-[100dvh] max-h-none rounded-none border-0 sm:h-auto sm:max-h-[92vh] sm:rounded-[28px] sm:border" : "max-h-[92vh] rounded-t-[28px] border sm:rounded-[28px]"} floating-shadow w-full overflow-y-auto bg-[var(--surface)] ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b bg-[var(--surface)] px-5 py-4 sm:px-6">
          {mobileMode === "fullscreen" && <Button className="shrink-0 sm:hidden" size="icon" variant="ghost" onClick={onClose} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>}
          <div className="min-w-0 flex-1"><h2 id={titleId} className="text-lg font-extrabold tracking-tight">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          <Button className={mobileMode === "fullscreen" ? "hidden sm:inline-flex" : undefined} size="icon" variant="ghost" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></Button>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}
