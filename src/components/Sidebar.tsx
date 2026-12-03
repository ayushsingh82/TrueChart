"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo, Wordmark } from "@/components/Logo";

const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ICONS: Record<string, React.ReactNode> = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" {...P} /><rect x="13.5" y="3.5" width="7" height="7" rx="2" {...P} /><rect x="3.5" y="13.5" width="7" height="7" rx="2" {...P} /><rect x="13.5" y="13.5" width="7" height="7" rx="2" {...P} /></>,
  funnel: <path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z" {...P} />,
  results: <path d="M4 20V10m5.3 10V4m5.4 16v-7M20 20v-4" {...P} />,
  tasks: <><path d="M8 6h12M8 12h12M8 18h12" {...P} /><circle cx="4" cy="6" r="1" {...P} /><circle cx="4" cy="12" r="1" {...P} /><circle cx="4" cy="18" r="1" {...P} /></>,
  audit: <><path d="M9 11.5 11.2 13.7 15.5 9.5" {...P} /><path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z" {...P} /></>,
  method: <><circle cx="12" cy="12" r="8.5" {...P} /><path d="M12 11v5M12 8h.01" {...P} /></>,
};

const NAV = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/dashboard/funnel", label: "Validation funnel", icon: "funnel" },
  { href: "/dashboard/results", label: "Agent results", icon: "results" },
  { href: "/dashboard/tasks", label: "Task explorer", icon: "tasks" },
  { href: "/dashboard/audit", label: "Human audit", icon: "audit" },
  { href: "/dashboard/method", label: "Method", icon: "method" },
];

function Links({ onNav }: { onNav?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => {
        const active = n.href === "/dashboard" ? path === "/dashboard" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNav}
            className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-light tracking-[-0.1px] transition-colors ${
              active ? "bg-[var(--brand)] text-white shadow-[0_6px_18px_rgba(0,120,60,0.25)]" : "text-[#55544f] hover:bg-black/5 hover:text-[#17171a]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>{ICONS[n.icon]}</svg>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* phone: top bar + sheet */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-white/85 px-4 py-3 ring-1 ring-black/5 backdrop-blur-xl md:hidden">
        <Link href="/" className="flex items-center gap-2"><Logo size={30} /><Wordmark className="text-[17px]" accent="#00a651" /></Link>
        <button onClick={() => setOpen((o) => !o)} className="rounded-full bg-[#17171a] px-4 py-2 text-xs font-semibold text-white" aria-expanded={open}>
          {open ? "Close" : "Menu"}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-[58px] z-30 bg-white p-3 shadow-xl ring-1 ring-black/5 md:hidden">
          <Links onNav={() => setOpen(false)} />
        </div>
      )}

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 p-4 md:flex">
        <div className="flex h-full flex-col gap-6 rounded-[28px] bg-white p-3 ring-1 ring-black/5">
          <Link href="/" className="flex items-center gap-2.5 px-2 pt-2">
            <Logo size={34} />
            <Wordmark className="text-[20px]" accent="#00a651" />
          </Link>
          <Links />
          <div className="mt-auto overflow-hidden rounded-[22px] bg-[linear-gradient(160deg,#00602f,#00a651_60%,#7fe0a7)] p-4 text-white">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/75">Current run</p>
            <p className="mt-1 text-[15px] font-light leading-snug">Baseline agents on seeded tasks</p>
            <p className="mt-2 text-xs font-light leading-snug text-white/80">Every verdict comes from code oracles. No LLM judges.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
