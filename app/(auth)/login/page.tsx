import type { Metadata } from "next";
import { Settings2 } from "lucide-react";
import { LoginForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  const configured = isSupabaseConfigured();
  return (
    <Card tone="paper">
      <CardContent className="p-6 sm:p-7">
        <h1 className="text-4xl font-extrabold leading-none tracking-[-0.045em]">Welcome back</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Sign in to the Copycats team workspace.</p>
        {!configured && (
          <div className="mb-5 flex gap-3 rounded-xl bg-[var(--warning-soft)] p-3 text-sm text-[var(--warning)]">
            <Settings2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Setup required: add Supabase values to <code>.env.local</code>.</span>
          </div>
        )}
        <LoginForm />
      </CardContent>
    </Card>
  );
}
