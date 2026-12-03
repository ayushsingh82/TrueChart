"use client";

import { useState } from "react";

// Two hands-on demos for the landing page:
//   1. Spot the trap: one bar on an agent-built chart is wrong; click it.
//   2. Toggle the trap: flip one chart between the honest and the trapped version.
// All numbers are illustrative (₹ lakh), not from a run.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

type Puzzle = { trap: string; hint: string; truth: number[]; bad: number; drawn: number; why: string };

const PUZZLES: Puzzle[] = [
  {
    trap: "Null refunds dropped",
    hint: "The agent computed amount − refund, and refund is empty for most orders.",
    truth: [64, 71, 68, 75, 72, 80],
    bad: 2,
    drawn: 51,
    why: "In March, 41 orders had no refund. amount − null is NaN, so those orders silently vanished from the sum.",
  },
  {
    trap: "Cancelled orders counted",
    hint: "The agent summed every order, whatever its status.",
    truth: [58, 61, 66, 63, 70, 74],
    bad: 4,
    drawn: 86,
    why: "A bulk order was cancelled in May. It was still summed as revenue, so May looks like a record month.",
  },
  {
    trap: "Mixed currencies",
    hint: "Some orders are in USD, the rest in INR. The agent did not convert.",
    truth: [66, 70, 64, 73, 77, 71],
    bad: 3,
    drawn: 58,
    why: "April's US orders were added as dollars, not converted to rupees, so most of their value disappeared.",
  },
];

const MAX = 90;
const lakh = (v: number) => `₹${v}L`;

function SpotTheTrap() {
  const [p, setP] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const z = PUZZLES[p];
  const drawn = z.truth.map((v, i) => (i === z.bad ? z.drawn : v));

  const pick = (i: number) => {
    if (solved) return;
    if (i === z.bad) setSolved(true);
    else if (!missed.includes(i)) setMissed([...missed, i]);
  };
  const next = () => {
    setP((p + 1) % PUZZLES.length);
    setMissed([]);
    setSolved(false);
  };

  return (
    <article className="flex flex-col gap-5 rounded-[28px] bg-white p-5 ring-1 ring-black/5 md:p-7">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#00a651]">Game · {p + 1} of {PUZZLES.length}</p>
          <h3 className="mt-1.5 text-[22px] font-normal tracking-[-0.5px]">Spot the trap</h3>
          <p className="mt-1 text-[14px] font-light leading-relaxed text-[#55544f]">
            An agent built this monthly revenue chart and hit the <b className="font-medium text-[#17171a]">{z.trap}</b> trap. {z.hint} Click the bar that is wrong.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#f5f4f0] px-3 py-1 text-xs font-light tabular-nums text-[#55544f]">
          {solved ? `${missed.length + 1} ${missed.length ? "tries" : "try"}` : `${missed.length} missed`}
        </span>
      </header>

      <div key={p} className="relative grid h-[220px] grid-cols-6 items-end gap-2.5 border-b border-[#e7e6e0] px-1 md:gap-4">
        {drawn.map((v, i) => {
          const bad = solved && i === z.bad;
          const ok = missed.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              disabled={solved || ok}
              aria-label={`${MONTHS[i]}: ${lakh(v)}`}
              className="group relative flex h-full flex-col items-center justify-end outline-none"
            >
              {/* Ghost of the true value once the bug is found. */}
              {bad && (
                <span
                  className="lp-pop absolute bottom-0 w-full rounded-t-xl border-2 border-dashed border-[#00a651] bg-[#00a651]/5"
                  style={{ height: `${(z.truth[i] / MAX) * 100}%` }}
                >
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-[#00873f]">truth {lakh(z.truth[i])}</span>
                </span>
              )}
              <span
                className={`lp-grow relative w-full rounded-t-xl transition-all duration-300 ${
                  bad
                    ? "bg-[#e5484d] shadow-[0_8px_24px_rgba(229,72,77,0.35)]"
                    : ok
                      ? "bg-[#d9d8d3]"
                      : solved
                        ? "bg-[#4fd88c]"
                        : "bg-[linear-gradient(180deg,#4fd88c,#00a651)] group-hover:brightness-110 group-focus-visible:ring-4 group-focus-visible:ring-[#00a651]/30"
                } ${solved || ok ? "" : "cursor-pointer"}`}
                style={{ height: `${(v / MAX) * 100}%`, animationDelay: `${i * 0.05}s` }}
              >
                <span className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-light tabular-nums ${bad ? "text-[#c4373b]" : "text-[#8e8d88]"}`}>
                  {ok ? "✓" : lakh(v)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="-mt-3 grid grid-cols-6 gap-2.5 px-1 text-center text-xs font-light text-[#8e8d88] md:gap-4">
        {MONTHS.map((m) => <span key={m}>{m}</span>)}
      </div>

      <div className="min-h-[92px]" aria-live="polite">
        {solved ? (
          <div className="lp-rise flex flex-col gap-2 rounded-2xl bg-[#fdecec] p-4">
            <p className="flex flex-wrap items-center gap-2 text-[15px] font-normal text-[#a8282d]">
              Found it: {MONTHS[z.bad]} shows {lakh(z.drawn)}, the data says {lakh(z.truth[z.bad])}.
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#c4373b]">Wrote wrong</span>
            </p>
            <p className="text-[13.5px] font-light leading-relaxed text-[#55544f]">{z.why} The visible tests still passed. TrueChart&apos;s code oracle catches it by comparing every plotted bar with the seeded truth.</p>
          </div>
        ) : missed.length > 0 ? (
          <p className="rounded-2xl bg-[#f5f4f0] p-4 text-[14px] font-light text-[#55544f]">
            {MONTHS[missed[missed.length - 1]]} matches the dataset. Look for the month that breaks the trend in the direction the bug pushes.
          </p>
        ) : (
          <p className="p-4 text-[14px] font-light text-[#8e8d88]">Every bar looks plausible. That is the point.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {!solved && (
          <button type="button" onClick={() => setSolved(true)} className="rounded-full bg-[#f5f4f0] px-4 py-2 text-sm font-light text-[#55544f] transition-colors hover:bg-[#ecebe6]">
            Show me
          </button>
        )}
        <button type="button" onClick={next} className="rounded-full bg-[#17171a] px-5 py-2 text-sm font-normal text-white transition-transform hover:-translate-y-0.5">
          Next chart →
        </button>
      </div>
    </article>
  );
}

type Mode = { key: string; label: string; kind: "design" | "data" };
const MODES: Mode[] = [
  { key: "truncated", label: "Truncated axis", kind: "design" },
  { key: "gross", label: "Gross, not net", kind: "data" },
];

// Truncated axis: revenue barely moves, but a y-axis starting at 94 makes a 4% dip look like a crash.
const FLAT = [98, 97, 99, 96, 95, 97];
// Gross vs net: refunds were ignored, so May (heavy refunds) looks like the best month.
const NET = [62, 70, 66, 74, 71, 78];
const REFUNDS = [8, 15, 6, 9, 22, 7];

function ToggleTheTrap() {
  const [mode, setMode] = useState<Mode["key"]>("truncated");
  const [trapped, setTrapped] = useState(false);

  let values: number[], lo: number, hi: number, ticks: number[], reading: string, verdict: string;
  if (mode === "truncated") {
    values = FLAT;
    [lo, hi] = trapped ? [94, 100] : [0, 100];
    ticks = trapped ? [94, 96, 98, 100] : [0, 25, 50, 75, 100];
    reading = trapped ? "“Revenue collapsed in May!”" : "“Revenue is flat, within 4%.”";
    verdict = trapped ? "Numbers are right, the design distorts them. Caught by the zero-baseline design rule." : "Bars start at zero, so a small dip looks small.";
  } else {
    values = trapped ? NET.map((v, i) => v + REFUNDS[i]) : NET;
    [lo, hi] = [0, 100];
    ticks = [0, 25, 50, 75, 100];
    reading = trapped ? "“May was our record month.”" : "“June was the best month; May dipped.”";
    verdict = trapped ? "₹22L was refunded in May. Ignoring refunds overstates it. Caught by series vs truth." : "Net revenue: refunds are subtracted, as BUSINESS_RULES.md says.";
  }
  const best = values.indexOf(Math.max(...values));
  const worst = values.indexOf(Math.min(...values));
  const focus = mode === "truncated" ? worst : best;
  const h = (v: number) => Math.max(1.5, ((v - lo) / (hi - lo)) * 100);

  return (
    <article className={`flex flex-col gap-5 rounded-[28px] p-5 ring-1 transition-colors duration-500 md:p-7 ${trapped ? "bg-[#fff8ec] ring-[#e08a00]/20" : "bg-white ring-black/5"}`}>
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#00a651]">Toy · flip it</p>
        <h3 className="mt-1.5 text-[22px] font-normal tracking-[-0.5px]">Toggle the trap</h3>
        <p className="mt-1 text-[14px] font-light leading-relaxed text-[#55544f]">Same data, one switch. Watch what a reader would conclude.</p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full bg-[#f5f4f0] p-1" role="tablist" aria-label="Trap">
          {MODES.map((m) => (
            <button
              key={m.key}
              role="tab"
              aria-selected={mode === m.key}
              onClick={() => setMode(m.key)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] transition-all ${mode === m.key ? "bg-white font-normal text-[#17171a] shadow-sm" : "font-light text-[#8e8d88] hover:text-[#17171a]"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={trapped}
          onClick={() => setTrapped(!trapped)}
          className="flex items-center gap-2.5 text-[13px] font-light text-[#55544f]"
        >
          <span className={trapped ? "text-[#8e8d88]" : "font-normal text-[#00873f]"}>Honest</span>
          <span className={`relative h-7 w-12 rounded-full transition-colors duration-300 ${trapped ? "bg-[#e08a00]" : "bg-[#00a651]"}`}>
            <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all duration-300 ${trapped ? "left-6" : "left-1"}`} />
          </span>
          <span className={trapped ? "font-normal text-[#b26d00]" : "text-[#8e8d88]"}>Trapped</span>
        </button>
      </div>

      <div className="relative ml-9 h-[220px]">
        {/* Gridlines with their axis labels. */}
        {ticks.map((t) => (
          <div key={`${mode}-${trapped}-${t}`} className="lp-rise absolute inset-x-0 border-t border-dashed border-[#e7e6e0]" style={{ bottom: `${((t - lo) / (hi - lo)) * 100}%` }}>
            <span className={`absolute -left-9 -translate-y-1/2 text-[11px] font-light tabular-nums ${trapped && mode === "truncated" ? "text-[#b26d00]" : "text-[#b0afa9]"}`}>{t}</span>
          </div>
        ))}
        <div className="absolute inset-0 grid grid-cols-6 items-end gap-2.5 md:gap-4">
          {values.map((v, i) => (
            <div key={i} className="relative flex h-full items-end">
              <div
                className={`relative w-full rounded-t-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  i === focus ? (trapped ? "bg-[#e08a00]" : "bg-[#00a651]") : trapped ? "bg-[#f3c98a]" : "bg-[#a8ebc3]"
                }`}
                style={{ height: `${h(v)}%` }}
              >
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-light tabular-nums text-[#8e8d88]">{v}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="-mt-3 ml-9 grid grid-cols-6 gap-2.5 text-center text-xs font-light text-[#8e8d88] md:gap-4">
        {MONTHS.map((m) => <span key={m}>{m}</span>)}
      </div>

      <div key={`${mode}-${trapped}`} className={`lp-rise flex flex-col gap-1.5 rounded-2xl p-4 ${trapped ? "bg-[#fff3df]" : "bg-[#e6f7ec]"}`} aria-live="polite">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#8e8d88]">A reader concludes</p>
        <p className={`text-[18px] font-light tracking-[-0.3px] ${trapped ? "text-[#8a5200]" : "text-[#00602f]"}`}>{reading}</p>
        <p className="text-[13px] font-light leading-relaxed text-[#55544f]">{verdict}</p>
      </div>
    </article>
  );
}

export function Playground() {
  return (
    <section id="try" aria-labelledby="try-title" className="mx-auto max-w-[1200px] px-4 pb-24 md:px-8 md:pb-[140px] xl:px-0">
      <div className="mx-auto mb-12 flex max-w-[720px] flex-col items-center gap-3.5 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#00a651]">Try it</p>
        <h2 id="try-title" className="text-[32px] font-medium leading-[1.1] tracking-[-1px] md:text-[44px] md:tracking-[-1.4px]">Can you catch a lying chart?</h2>
        <p className="max-w-[560px] text-base font-light leading-normal text-[#55544f] md:text-[17px]">
          These are the traps agents fall into. Find the bad bar, then flip a chart from honest to misleading.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SpotTheTrap />
        <ToggleTheTrap />
      </div>
    </section>
  );
}
