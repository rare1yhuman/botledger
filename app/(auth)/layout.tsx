import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CoverPattern } from "@/components/ui/cover-pattern";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--ink)] p-5 text-[var(--ink-foreground)]">
      <CoverPattern />
      <div className="absolute right-4 top-4 [--muted:rgba(248,243,228,0.65)] [--muted-surface:rgba(248,243,228,0.12)]"><ThemeToggle /></div>
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo inverse /></div>
        {children}
        <p className="mt-5 text-center text-xs text-white/55">Private workspace for Copycats · Grobots</p>
      </div>
    </main>
  );
}
