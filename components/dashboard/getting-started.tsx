"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Boxes, FolderKanban, PackageCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const storageKey = "botledger-guide-dismissed-v1";
const storageEvent = "botledger-guide-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(storageEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(storageEvent, callback);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(storageKey) === "true";
}

export function GettingStarted() {
  const dismissed = useSyncExternalStore(subscribe, getSnapshot, () => false);
  if (dismissed) return null;
  const steps = [
    { icon: Boxes, number: "1", title: "Find a part", text: "Open Stock to see what is available." },
    { icon: PackageCheck, number: "2", title: "Record what you take", text: "Check it out, then return it when finished." },
    { icon: FolderKanban, number: "3", title: "Follow the build", text: "Open Builds for tasks and team updates." },
  ];

  return (
    <section className="mb-6 overflow-hidden rounded-[18px] border border-[var(--accent)] bg-[var(--accent-soft)]" aria-labelledby="quick-start-title">
      <div className="flex items-start justify-between gap-4 px-5 pt-5">
        <div><p className="text-xs font-semibold text-[var(--accent-strong)]">30-second guide</p><h2 id="quick-start-title" className="mt-1 text-lg font-bold">How BotLedger works</h2></div>
        <Button variant="quiet" size="icon" aria-label="Dismiss quick guide" onClick={() => { window.localStorage.setItem(storageKey, "true"); window.dispatchEvent(new Event(storageEvent)); }}><X className="h-4 w-4" /></Button>
      </div>
      <ol className="grid gap-3 p-5 pt-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, number, title, text }) => (
          <li key={number} className="flex gap-3 rounded-xl bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]"><Icon className="h-4 w-4" /></span>
            <div><p className="text-sm font-bold">{number}. {title}</p><p className="mt-0.5 text-xs leading-5 text-muted">{text}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HowItWorksButton() {
  const router = useRouter();
  return (
    <Button variant="secondary" className="w-full justify-start" onClick={() => {
      window.localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(storageEvent));
      router.push("/");
    }}>
      How the app works
    </Button>
  );
}
