export function Progress({ value, label }: { value: number; label?: string }) {
  const safeValue = Math.min(100, Math.max(0, value));
  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">{label}</span>
          <span className="font-bold tabular-nums">{safeValue}%</span>
        </div>
      )}
      <div
        className="h-2.5 overflow-hidden rounded-full bg-[var(--muted-surface)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
      >
        <div
          className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-500"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}
