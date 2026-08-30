import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PasswordResetRequestForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <Card tone="paper"><CardContent className="p-6 sm:p-8">
      <Link href="/login" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-[var(--foreground)]"><ArrowLeft className="h-4 w-4" />Back to sign in</Link>
      <h1 className="text-4xl font-extrabold leading-none tracking-[-0.045em]">Reset your password</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">We’ll email you a secure link to choose a new password.</p>
      <PasswordResetRequestForm />
    </CardContent></Card>
  );
}
