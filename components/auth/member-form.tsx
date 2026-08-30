"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { createMember, type MemberFormState } from "@/lib/actions/users";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

export function MemberForm({ onCreated }: { onCreated(password: string): void }) {
  const [state, action, pending] = useActionState(createMember, { ok: false } as MemberFormState);
  useEffect(() => { if (state.ok && state.temporaryPassword) onCreated(state.temporaryPassword); }, [state, onCreated]);
  return (
    <form action={action} className="space-y-4">
      {state.error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{state.error}</p>}
      <div><Label htmlFor="member-name">Display name</Label><Input id="member-name" name="displayName" placeholder="Aarav Sharma" required /></div>
      <div><Label htmlFor="member-email">Email address</Label><Input id="member-email" name="email" type="email" placeholder="aarav@team.org" required /></div>
      <div><Label htmlFor="member-role">Role</Label><Select id="member-role" name="role" defaultValue="member"><option value="member">Member</option><option value="admin">Admin</option></Select></div>
      <div><Label htmlFor="member-password">Temporary password</Label><Input id="member-password" name="temporaryPassword" type="password" minLength={10} required /><p className="mt-1.5 text-xs text-muted">Share securely. The member must replace it on first login.</p></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Create member account</Button>
    </form>
  );
}
