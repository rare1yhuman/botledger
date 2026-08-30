"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, FolderKanban, House, MoreHorizontal, PackageCheck, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

const primary = [
  { href: "/", label: "Home", icon: House },
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/my-items", label: "My items", icon: PackageCheck },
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
            "flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-muted transition-colors",
            active(pathname, href) && "bg-[var(--primary-soft)] text-[var(--primary)]",
            !active(pathname, href) && "hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]",
          )}
        >
          <Icon className="h-[18px] w-[18px]" />{label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();
  const links = [...primary.slice(0, 3), primary[3], { href: "/settings", label: "More", icon: MoreHorizontal }];
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold text-muted",
            active(pathname, href) && "text-[var(--primary)]",
          )}
        >
          <Icon className="h-5 w-5" /><span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
