import Link from "next/link";
import { LABELS, nice } from "@/lib/data";

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="muted mt-1 text-sm">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <div className="muted text-xs font-medium uppercase tracking-wide">{label}</div>
      <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="muted mt-1 text-xs">{hint}</div>}
    </div>
  );
}

export function Badge({ label }: { label: string }) {
  const l = LABELS[label] ?? { text: nice(label), color: "var(--muted)" };
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ color: l.color, background: `color-mix(in srgb, ${l.color} 14%, transparent)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.color }} />
      {l.text}
    </span>
  );
}

export function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <header className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--line)" }}>
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </header>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

export function StackedBar({ labels }: { labels: Record<string, number> }) {
  const total = Object.values(labels).reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="flex h-2.5 w-full min-w-28 overflow-hidden rounded-full" style={{ background: "var(--line)" }}>
      {Object.entries(labels).map(([k, v]) => (
        <div key={k} title={`${LABELS[k]?.text ?? k}: ${v}`} style={{ width: `${(v / total) * 100}%`, background: LABELS[k]?.color ?? "var(--muted)" }} />
      ))}
    </div>
  );
}

export function CIBar({ rate, ci }: { rate: number; ci: [number, number] }) {
  return (
    <div className="relative h-2.5 w-full min-w-28 rounded-full" style={{ background: "var(--line)" }} title={`${(rate * 100).toFixed(0)}% (95% CI ${(ci[0] * 100).toFixed(0)}–${(ci[1] * 100).toFixed(0)}%)`}>
      <div className="absolute inset-y-0 rounded-full opacity-30" style={{ left: `${ci[0] * 100}%`, width: `${(ci[1] - ci[0]) * 100}%`, background: "var(--brand)" }} />
      <div className="absolute -top-0.5 h-3.5 w-1 rounded" style={{ left: `calc(${rate * 100}% - 2px)`, background: "var(--brand)" }} />
    </div>
  );
}

export function Legend({ keys }: { keys: string[] }) {
  return (
    <div className="flex flex-wrap gap-3 px-4 py-3 text-xs">
      {keys.map((k) => (
        <span key={k} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: LABELS[k]?.color }} />
          {LABELS[k]?.text ?? k}
        </span>
      ))}
    </div>
  );
}

export const TaskLink = ({ id }: { id: string }) => (
  <Link href={`/tasks/${id}`} className="font-mono text-xs underline-offset-2 hover:underline" style={{ color: "var(--brand)" }}>
    {id}
  </Link>
);
