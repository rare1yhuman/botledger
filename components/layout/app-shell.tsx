import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { DesktopNavigation, MobileNavigation } from "@/components/layout/app-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import type { Profile } from "@/lib/types";

export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-[var(--surface)] p-3 md:flex">
        <div className="px-2 py-2.5"><Logo /></div>
        <div className="mt-6 flex-1"><DesktopNavigation role={profile.role} /></div>
        <div className="border-t pt-3">
          <Link href="/my-items" className="flex items-center gap-3 rounded-xl p-2 hover:bg-[var(--muted-surface)]">
            <Avatar name={profile.display_name} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{profile.display_name}</p><p className="text-xs capitalize text-muted">{profile.role}</p></div>
          </Link>
          <div className="mt-1 px-1"><ThemeToggle /></div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-[color-mix(in_srgb,var(--background)_94%,transparent)] px-4 backdrop-blur-xl md:hidden">
          <Logo /><Link href="/my-items" aria-label="Open my account"><Avatar name={profile.display_name} size="sm" /></Link>
        </header>
        <main className="main-content"><div className="page-container">{children}</div></main>
      </div>
      <MobileNavigation />
    </div>
  );
}
