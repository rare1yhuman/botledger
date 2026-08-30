import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,color-mix(in_srgb,var(--primary)_12%,transparent),transparent_28%),radial-gradient(circle_at_85%_80%,color-mix(in_srgb,var(--primary)_8%,transparent),transparent_30%)]" />
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="relative w-full max-w-md">
        <div className="mb-7 flex justify-center"><Logo /></div>
        {children}
        <p className="mt-6 text-center text-xs text-muted">Private workspace for your autonomous robotics team</p>
      </div>
    </main>
  );
}
