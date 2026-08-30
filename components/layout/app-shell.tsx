import { LogOut } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { DesktopNavigation, MobileNavigation } from "@/components/layout/app-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { InstallButton } from "@/components/layout/install-button";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth";
import type { Profile } from "@/lib/types";

export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <aside className="sticky top-0 hidden h-screen flex-col bg-[var(--ink)] p-3 text-[var(--ink-foreground)] md:flex">
        <div className="px-2 py-2.5"><Logo inverse /></div>
        <div className="mt-5 flex-1"><DesktopNavigation role={profile.role} /></div>
        <div className="space-y-2">
          <InstallButton />
          <div className="flex items-center gap-3 border-t border-white/10 px-1 pt-3 [--foreground:#f8f3e4] [--muted:rgba(248,243,228,0.62)] [--muted-surface:rgba(248,243,228,0.12)]">
            <Avatar name={profile.display_name} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{profile.display_name}</p><p className="text-xs capitalize text-white/55">{profile.role}</p></div>
            <ThemeToggle />
            <form action={logoutAction}><Button type="submit" size="icon" variant="ghost" aria-label="Sign out"><LogOut className="h-4 w-4" /></Button></form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-[color-mix(in_srgb,var(--background)_88%,transparent)] px-4 backdrop-blur-xl md:hidden">
          <Logo /><div className="flex items-center gap-1"><ThemeToggle /><Avatar name={profile.display_name} size="sm" /></div>
        </header>
        <main className="main-content"><div className="page-container">{children}</div></main>
      </div>
      <MobileNavigation />
    </div>
  );
}
