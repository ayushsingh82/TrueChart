"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/funnel", label: "Validation funnel" },
  { href: "/results", label: "Agent results" },
  { href: "/tasks", label: "Task explorer" },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r p-4 md:flex" style={{ borderColor: "var(--line)", background: "var(--panel)" }}>
      <div className="mb-6 flex items-center gap-2 px-2">
        <div className="grid h-7 w-7 place-items-center rounded-lg text-sm font-bold text-white" style={{ background: "var(--brand)" }}>T</div>
        <span className="font-semibold tracking-tight">TrueChart</span>
      </div>
      <nav className="flex flex-col gap-1">
        {NAV.map((n) => {
          const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium transition-colors" style={active ? { background: "color-mix(in srgb, var(--brand) 12%, transparent)", color: "var(--brand)" } : { color: "var(--muted)" }}>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="muted mt-auto px-2 text-xs">Seed 42 · fake-agent run<br />Benchmark for AI-built charts</div>
    </aside>
  );
}
