"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, FolderKanban, House, PackageCheck, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

const primary = [
  { href: "/", label: "Home", icon: House },
  { href: "/inventory", label: "Stock", icon: Boxes },
  { href: "/projects", label: "Builds", icon: FolderKanban },
  { href: "/my-items", label: "Me", icon: PackageCheck },
];

function active(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function DesktopNavigation({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const links = role === "admin"
    ? [...primary, { href: "/admin/users", label: "Team", icon: Users }, { href: "/settings", label: "Settings", icon: Settings }]
    : [...primary, { href: "/settings", label: "Settings", icon: Settings }];
  return (
    <nav className="space-y-1" aria-label="Main navigation">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
            active(pathname, href) && "bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]",
            !active(pathname, href) && "text-muted hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]",
          )}
          aria-current={active(pathname, href) ? "page" : undefined}
        >
          <Icon className="h-[18px] w-[18px]" />{label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();
  const links = primary;
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const isActive = active(pathname, href) || (href === "/my-items" && (pathname.startsWith("/settings") || pathname.startsWith("/admin/users")));
        return (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors",
            isActive && "bg-[var(--accent-soft)] text-[var(--accent-strong)]",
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
