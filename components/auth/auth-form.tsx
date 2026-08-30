"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import type { AuthActionState } from "@/lib/actions/auth";
import { loginAction, requestPasswordResetAction, updatePasswordAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function Message({ state }: { state: AuthActionState }) {
  if (!state.error && !state.success) return null;
  const success = Boolean(state.success);
  return (
    <div
      role="status"
      className={`flex gap-2.5 rounded-xl p-3 text-sm ${
        success ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--danger-soft)] text-[var(--danger)]"
      }`}
    >
      {success ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{state.success ?? state.error}</span>
    </div>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <Message state={state} />
      <div><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" autoComplete="email" placeholder="you@team.org" required /></div>
      <div><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link href="/reset-password" className="mb-1.5 text-xs font-semibold text-[var(--primary)] hover:underline">Forgot password?</Link></div><Input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
      </Button>
    </form>
  );
}

export function PasswordResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, {});
  return (
    <form action={action} className="space-y-4">
      <Message state={state} />
      <div><Label htmlFor="email">Account email</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Send reset link</Button>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, {});
  return (
    <form action={action} className="space-y-4">
      <Message state={state} />
      <div><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /><p className="mt-1.5 text-xs text-muted">At least 10 characters with uppercase, lowercase, and a number.</p></div>
      <div><Label htmlFor="confirmPassword">Confirm password</Label><Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required /></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save password</Button>
    </form>
  );
}
