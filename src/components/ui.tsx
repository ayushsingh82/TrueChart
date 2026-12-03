import Link from "next/link";
import { LABELS, nice } from "@/lib/data";

export function PageHead({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand)]">{eyebrow}</p>}
        <h1 className="mt-2 text-[30px] font-medium leading-[1.1] tracking-[-1px] md:text-[38px] md:tracking-[-1.3px]">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[15px] leading-normal text-[#55544f]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "light" }: { label: string; value: string; hint?: string; tone?: "light" | "green" }) {
  const g = tone === "green";
  return (
    <div className={`rounded-[24px] p-5 ${g ? "bg-[linear-gradient(160deg,#00602f,#00a651)] text-white" : "bg-white ring-1 ring-black/5"}`}>
      <div className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${g ? "text-white/70" : "text-[#8e8d88]"}`}>{label}</div>
      <div className="mt-3 text-[40px] font-semibold leading-none tracking-[-1.6px] tabular-nums">{value}</div>
      {hint && <div className={`mt-2 text-[13px] ${g ? "text-white/80" : "text-[#8e8d88]"}`}>{hint}</div>}
    </div>
  );
}

export function Badge({ label }: { label: string }) {
  const l = LABELS[label] ?? { text: nice(label), color: "var(--muted)" };
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ color: l.color, background: `color-mix(in srgb, ${l.color} 12%, white)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.color }} />
      {l.text}
    </span>
  );
}

export function Panel({ title, children, action, sub }: { title: string; children: React.ReactNode; action?: React.ReactNode; sub?: string }) {
  return (
    <section className="card overflow-hidden">
      <header className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-5 pb-4 pt-5">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.3px] text-[#17171a]">{title}</h2>
          {sub && <p className="mt-1 text-[13px] font-light text-[#8e8d88]">{sub}</p>}
        </div>
        {action}
      </header>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

/** Pill-shaped header link used as a Panel action. */
export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--brand-tint)] px-3 py-1.5 text-xs font-medium text-[var(--brand-deep)] transition-colors hover:bg-[#d3f1de]">
      {children}
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 3.5 10.5 8 6 12.5" /></svg>
    </Link>
  );
}

export function StackedBar({ labels }: { labels: Record<string, number> }) {
  const entries = Object.entries(labels).filter(([, v]) => v > 0);
  const total = entries.reduce((a, [, v]) => a + v, 0) || 1;
  return (
    <div className="flex h-4 w-full min-w-28 gap-[3px] overflow-hidden rounded-full bg-[#efeee9]">
      {entries.map(([k, v]) => {
        const w = (v / total) * 100;
        return (
          <div
            key={k}
            title={`${LABELS[k]?.text ?? k}: ${v} (${w.toFixed(0)}%)`}
            className="grid h-full place-items-center first:rounded-l-full last:rounded-r-full"
            style={{ width: `${w}%`, background: LABELS[k]?.color ?? "var(--muted)" }}
          >
            {w >= 12 && <span className="text-[10px] font-medium tabular-nums text-white/95">{v}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function CIBar({ rate, ci }: { rate: number; ci: [number, number] }) {
  return (
    <div className="relative w-full min-w-28 pb-4">
      <div className="relative h-3 rounded-full bg-[#efeee9]" title={`${(rate * 100).toFixed(0)}% (95% CI ${(ci[0] * 100).toFixed(0)}–${(ci[1] * 100).toFixed(0)}%)`}>
        {[25, 50, 75].map((t) => <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-white" style={{ left: `${t}%` }} />)}
        <div className="absolute inset-y-0 rounded-full bg-[var(--brand)] opacity-30" style={{ left: `${ci[0] * 100}%`, width: `${Math.max(1.5, (ci[1] - ci[0]) * 100)}%` }} />
        <div
          className="absolute top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[var(--brand-deep)] shadow-[0_2px_6px_rgba(0,60,30,0.3)]"
          style={{ left: `${Math.min(100, Math.max(0, rate * 100))}%` }}
        />
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex justify-between text-[10px] font-light tabular-nums text-[#b0afa9]">
        <span>0%</span><span>50%</span><span>100%</span>
      </div>
    </div>
  );
}

export function Legend({ keys }: { keys: string[] }) {
  return (
    <div className="flex flex-wrap gap-2 px-5 pb-1 pt-4">
      {keys.map((k) => (
        <span key={k} className="flex items-center gap-1.5 rounded-full bg-[#f5f4f0] px-2.5 py-1 text-xs font-light text-[#55544f]">
          <span className="size-2 rounded-full" style={{ background: LABELS[k]?.color }} />
          {LABELS[k]?.text ?? k}
        </span>
      ))}
    </div>
  );
}

export function Chip({ children, tone = "grey" }: { children: React.ReactNode; tone?: "grey" | "green" | "red" }) {
  const c = tone === "green" ? "bg-[var(--brand-tint)] text-[var(--brand-deep)]" : tone === "red" ? "bg-[#fdecec] text-[#c4373b]" : "bg-[#f3f2ee] text-[#55544f]";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

export const TaskLink = ({ id }: { id: string }) => (
  <Link href={`/dashboard/tasks/${id}`} className="rounded-full bg-[var(--brand-tint)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--brand-deep)] hover:bg-[#d3f1de]">
    {id}
  </Link>
);
