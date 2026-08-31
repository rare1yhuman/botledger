"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, FolderKanban, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const primary = [
  { href: "/inventory", label: "Stock", icon: Boxes },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/my-items", label: "Account", icon: UserRound },
];

function active(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function isActiveRoute(pathname: string, href: string) {
  return active(pathname, href) || (href === "/my-items" && (pathname.startsWith("/settings") || pathname.startsWith("/admin/users")));
}

export function DesktopNavigation() {
  const pathname = usePathname();
  return (
    <nav className="space-y-1" aria-label="Main navigation">
      {primary.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
            isActiveRoute(pathname, href) && "bg-[var(--primary-soft)] text-[var(--primary)]",
            !isActiveRoute(pathname, href) && "text-muted hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]",
          )}
          aria-current={isActiveRoute(pathname, href) ? "page" : undefined}
        >
          <Icon className="h-[18px] w-[18px]" />{label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      {primary.map(({ href, label, icon: Icon }) => {
        const isActive = isActiveRoute(pathname, href);
        return (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors",
            isActive && "bg-[var(--primary-soft)] text-[var(--primary)]",
            !isActive && "text-muted",
          )}
          aria-current={isActive ? "page" : undefined}
        >
          <Icon className="h-5 w-5" /><span>{label}</span>
        </Link>
      );})}
    </nav>
  );
}
