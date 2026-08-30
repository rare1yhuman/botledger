"use client";

import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { CheckCircle2, Copy, Loader2, Plus, ShieldCheck, UserRoundCheck, UserRoundX } from "lucide-react";
import type { AdminUser } from "@/lib/queries/users";
import { setMemberActive, setMemberRole } from "@/lib/actions/users";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { FloatingAction } from "@/components/ui/floating-action";
import { coverToneFromId } from "@/lib/utils";

const MemberForm = dynamic(() => import("@/components/auth/member-form").then((module) => module.MemberForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-12" /></div>,
});

export function TeamWorkspace({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const [creating, setCreating] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setError(undefined); startTransition(async () => { const result = await action(); if (!result.ok) setError(result.error); else { setMessage(success); window.setTimeout(() => setMessage(undefined), 4000); } });
  }
  return (
    <>
      <div className="mb-5 hidden justify-end sm:flex"><Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Add member</Button></div>
      {(message || error) && <p role="status" className={`mb-4 rounded-xl p-3 text-sm font-semibold ${error ? "bg-[var(--danger-soft)] text-[var(--danger)]" : "bg-[var(--success-soft)] text-[var(--success)]"}`}>{error ?? message}</p>}
      <div className="grid gap-3">{users.map((user) => <Card key={user.id} tone={coverToneFromId(user.id)} className={!user.is_active ? "opacity-65" : undefined}><CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"><div className="flex min-w-0 flex-1 items-center gap-3"><Avatar name={user.display_name} /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-bold">{user.display_name}</p>{user.id === currentUserId && <Badge>You</Badge>}{!user.is_active && <Badge tone="danger">Inactive</Badge>}</div><p className="truncate text-sm text-muted">{user.email}</p></div></div><div className="flex flex-wrap items-center gap-2"><Select aria-label={`Role for ${user.display_name}`} className="w-32" value={user.role} disabled={pending || !user.is_active} onChange={(event) => run(() => setMemberRole(user.id, event.target.value as "admin" | "member"), "Member role updated.")}><option value="member">Member</option><option value="admin">Admin</option></Select><Button variant="secondary" disabled={pending || user.id === currentUserId} onClick={() => run(() => setMemberActive(user.id, !user.is_active), user.is_active ? "Member deactivated." : "Member reactivated.")}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : user.is_active ? <UserRoundX className="h-4 w-4" /> : <UserRoundCheck className="h-4 w-4" />}{user.is_active ? "Deactivate" : "Reactivate"}</Button></div></CardContent></Card>)}</div>
      <Modal open={creating} onClose={() => setCreating(false)} title="Create team member" description="Provide a temporary login for a trusted teammate.">{creating && <MemberForm onCreated={(password) => { setCreating(false); setTemporaryPassword(password); }} />}</Modal>
      <Modal open={Boolean(temporaryPassword)} onClose={() => setTemporaryPassword(undefined)} title="Member account created" description="Share this temporary password now; it will not be shown again."><div className="space-y-4"><div className="flex items-center gap-3 rounded-xl bg-[var(--success-soft)] p-4 text-[var(--success)]"><CheckCircle2 className="h-5 w-5" /><span className="font-semibold">The login is ready.</span></div><div className="flex items-center gap-2 rounded-xl border p-3"><code className="min-w-0 flex-1 break-all text-sm font-bold">{temporaryPassword}</code><Button size="icon" variant="ghost" aria-label="Copy temporary password" onClick={() => navigator.clipboard.writeText(temporaryPassword ?? "")}><Copy className="h-4 w-4" /></Button></div><p className="text-sm text-muted">The member will be redirected to choose a private password after signing in.</p><Button className="w-full" onClick={() => setTemporaryPassword(undefined)}><ShieldCheck className="h-4 w-4" />Done</Button></div></Modal>
      <FloatingAction icon={Plus} label="Add member" onClick={() => setCreating(true)} />
    </>
  );
}
