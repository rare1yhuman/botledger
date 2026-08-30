import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, LogOut, MonitorSmartphone, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { InstallButton } from "@/components/layout/install-button";
import { logoutAction } from "@/lib/actions/auth";
import { requireProfile } from "@/lib/queries/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await requireProfile();
  return (
    <><PageHeader eyebrow="Account" title="Settings" description="Manage your BotLedger experience and team access." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardContent><div className="flex items-center gap-4"><Avatar name={profile.display_name} /><div><div className="flex items-center gap-2"><h2 className="font-extrabold">{profile.display_name}</h2><Badge tone={profile.role === "admin" ? "primary" : "neutral"}>{profile.role}</Badge></div><p className="mt-1 text-sm text-muted">Active team account</p></div></div><div className="mt-5 space-y-2 border-t pt-5"><Link href="/reset-password" className={buttonClass({ variant: "secondary", className: "w-full justify-start" })}><KeyRound className="h-4 w-4" />Change password</Link>{profile.role === "admin" && <Link href="/admin/users" className={buttonClass({ variant: "secondary", className: "w-full justify-start" })}><Users className="h-4 w-4" />Manage team members</Link>}<form action={logoutAction}><Button variant="danger" className="w-full justify-start" type="submit"><LogOut className="h-4 w-4" />Sign out</Button></form></div></CardContent></Card>
        <Card><CardContent><div className="flex items-start justify-between gap-4"><div><h2 className="flex items-center gap-2 font-extrabold"><MonitorSmartphone className="h-5 w-5 text-[var(--primary)]" />Appearance and app</h2><p className="mt-1 text-sm text-muted">BotLedger follows your device theme by default.</p></div><ThemeToggle /></div><div className="mt-5 border-t pt-5"><InstallButton /><div className="mt-3 flex gap-3 rounded-xl bg-[var(--success-soft)] p-4 text-sm text-[var(--success)]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><p>Private data is protected by your login and database permissions.</p></div></div></CardContent></Card>
      </div>
    </>
  );
}
