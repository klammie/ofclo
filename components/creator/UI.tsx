// components/creator/ui.tsx
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
        {description ? <p className="mt-1 text-sm text-zinc-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5 transition-colors hover:border-white/10">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm text-zinc-400">{label}</p>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-white tabular-nums">
        {value}
      </p>
      {sub ? <p className="mt-1 text-xs text-zinc-500">{sub}</p> : null}
    </div>
  );
}

export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-white/[0.06] bg-zinc-900/60 ${className}`}>
      {children}
    </section>
  );
}