import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/landing/Glyph";
import type { Summary } from "@/components/landing/Hero";
import { Logo, Wordmark } from "@/components/Logo";

const SEC = "text-xs font-semibold uppercase tracking-[0.22em] text-[#00a651]";
const H2 = "mt-3 text-[32px] font-medium leading-[1.1] tracking-[-1px] md:text-[48px] md:tracking-[-1.6px]";
const SVG = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Stat({ k, v, light }: { k: string; v: string; light?: boolean }) {
  return (
    <div className={`rounded-2xl px-3.5 py-2.5 ${light ? "bg-white/15 ring-1 ring-white/25" : "bg-white ring-1 ring-black/5"}`}>
      <p className={`text-[10.5px] font-normal uppercase tracking-[0.18em] ${light ? "text-white/70" : "text-[#8e8d88]"}`}>{k}</p>
      <p className={`mt-1 text-[16px] font-normal tracking-[-0.3px] tabular-nums ${light ? "text-white" : "text-[#17171a]"}`}>{v}</p>
    </div>
  );
}

// ---- Why trust it: bento ----

/** Figure -> extracted series -> compared with the dataset truth. Illustrative values. */
function OracleDiagram() {
  const rows: [string, string, string, boolean][] = [
    ["North", "₹9.82L", "₹9.82L", true],
    ["South", "₹7.41L", "₹7.41L", true],
    ["East", "₹6.10L", "₹6.93L", false],
  ];
  return (
    <div className="relative rounded-[22px] bg-white/15 p-4 ring-1 ring-white/30 backdrop-blur-md">
      <div className="flex items-center justify-between text-white">
        <p className="text-[11px] font-normal uppercase tracking-[0.16em] text-white/75">Plotted vs truth, May 2025</p>
        <p className="text-xs font-normal">Example</p>
      </div>
      <ul className="mt-3 flex flex-col gap-1.5">
        <li className="grid grid-cols-[1fr_1fr_1fr_24px] px-2.5 text-[10px] font-normal uppercase tracking-[0.14em] text-white/70"><span>Region</span><span>On chart</span><span>Dataset</span><span /></li>
        {rows.map(([r, a, b, ok]) => (
          <li key={r} className="grid grid-cols-[1fr_1fr_1fr_24px] items-center rounded-xl bg-white/90 px-2.5 py-1.5 text-sm tabular-nums text-[#17171a]">
            <span className="font-normal">{r}</span>
            <span className={ok ? "" : "font-normal text-[#c4373b]"}>{a}</span>
            <span>{b}</span>
            <svg viewBox="0 0 16 16" className={`h-4 w-4 ${ok ? "text-[#00a651]" : "text-[#e5484d]"}`} aria-hidden>
              {ok ? <path d="m3.5 8.5 3 3 6-7" {...SVG} /> : <path d="m4 4 8 8M12 4l-8 8" {...SVG} />}
            </svg>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FigurePipe() {
  const steps: [GlyphName, string][] = [["bars", "matplotlib figure"], ["code", "series extracted"], ["scale", "vs truth"]];
  return (
    <div className="flex items-center justify-between gap-2 rounded-[22px] bg-white/15 p-4 ring-1 ring-white/30 backdrop-blur-md">
      {steps.map(([g, l], i) => (
        <div key={l} className="flex items-center gap-2">
          <div className="flex flex-col items-center gap-1.5">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#00602f]"><Glyph name={g} className="h-5 w-5" /></span>
            <span className="text-center text-[11px] font-light leading-tight text-white/85">{l}</span>
          </div>
          {i < steps.length - 1 && <svg viewBox="0 0 48 24" className="h-5 w-8 shrink-0 text-white/80 md:w-10" aria-hidden><path d="M2 12h38m-7-7 7 7-7 7" {...SVG} /></svg>}
        </div>
      ))}
    </div>
  );
}

export function Bento({ s }: { s: Summary }) {
  return (
    <section id="why" aria-label="Why trust it" className="mx-auto max-w-[1200px] px-4 pb-24 md:px-8 md:pb-[140px] xl:px-0">
      <div className="mx-auto mb-12 max-w-[720px] text-center">
        <p className={SEC}>Why trust it</p>
        <h2 className={H2}>Every verdict comes from code, not a judge.</h2>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <article className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#00602f,#00a651_60%,#a8ebc3)] p-5 md:p-7">
          <div aria-hidden className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/25 blur-2xl" />
          <div className="relative flex flex-col gap-4">
            <FigurePipe />
            <OracleDiagram />
          </div>
          <div className="relative flex flex-col gap-3">
            <div className="flex flex-col gap-1.5 rounded-[22px] bg-white/80 p-5 ring-1 ring-white/90 backdrop-blur-[18px]">
              <h3 className="text-[22px] font-normal leading-tight tracking-[-0.6px] text-[#17171a]">Code oracles read the figure itself</h3>
              <p className="text-pretty text-[15px] leading-relaxed text-[#4a4945] font-light">
                We open the finished matplotlib figure, pull out every bar and line, and compare it with the seeded dataset&apos;s truth. Design rules
                (zero baseline, labelled units) are checked the same way.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat k="LLM judges" v="None" />
              <Stat k="Truth" v="pandas + SQL" />
              <Stat k="Checks" v="Series + design" />
            </div>
          </div>
        </article>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
            <article className="flex flex-col justify-between gap-6 rounded-[28px] bg-[#f5f4f0] p-6 md:p-7">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[17px] font-normal tracking-[-0.3px] text-[#17171a]">Tasks that cleared every gate</h3>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-[#00a651] ring-1 ring-black/5"><Glyph name="gate" className="h-6 w-6" /></span>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[56px] font-extralight leading-none tracking-[-2.2px] md:text-[64px]">
                  {s.accepted}<span className="text-[32px] text-[#b9b8b3]">/{s.generated}</span>
                </p>
                <p className="max-w-[340px] text-pretty text-[15px] leading-relaxed text-[#4a4945] font-light">
                  A task is kept only if the reference passes, the trap is caught, old tests still pass, repeat runs agree, the seed rebuilds it, the rules state how to avoid the trap, and injected bugs are all caught.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Stat k="Gates" v={String(s.gates)} />
                <Stat k="Seeds" v={String(s.seeds)} />
              </div>
            </article>

            <article className="flex flex-col justify-between gap-5 rounded-[28px] bg-[#00a651] p-6 md:p-7">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[17px] font-normal tracking-[-0.3px] text-white">Baselines that must hit 100% and 0%</h3>
              </div>
              <div className="flex flex-col gap-2.5">
                {[
                  { n: "perfect agent", w: "100%", t: "applies the reference patch" },
                  { n: "trap agent", w: "0%", t: "applies the planted bug" },
                  { n: "do-nothing agent", w: "0%", t: "changes nothing" },
                ].map((r) => (
                  <div key={r.n} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                    <div className="flex items-center justify-between text-white">
                      <p className="text-[15px] font-normal capitalize tracking-[-0.2px]">{r.n}</p>
                      <p className="text-[15px] font-normal tabular-nums">{r.w}</p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-white" style={{ width: r.w }} /></div>
                    <p className="mt-1.5 text-xs text-white/85">{r.t}</p>
                  </div>
                ))}
              </div>
              <p className="text-pretty text-[13px] leading-relaxed text-white/90 font-light">If either baseline is off, the harness is broken, not the model. Checked before any paid model runs.</p>
            </article>
          </div>

          <article className="relative grid gap-5 overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#078a47,#4fd88c)] p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:p-7">
            <div aria-hidden className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
            <div className="relative flex flex-col justify-between gap-5">
              <h3 className="text-[17px] font-normal tracking-[-0.3px] text-white">Same seed, same task</h3>
              <p className="text-balance text-[20px] font-light leading-[1.3] tracking-[-0.5px] text-white [text-shadow:0_1px_10px_rgba(0,50,20,0.25)] md:text-[24px]">
                Every dataset, task and rendered chart is hashed. Re-run from the seed and you get byte-identical results.
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Stat light k="Dataset" v="sha256" />
                <Stat light k="Task" v="sha256" />
                <Stat light k="Flake runs" v="5×" />
              </div>
            </div>
            <div className="relative flex flex-col justify-center gap-3 rounded-[22px] bg-white/90 p-4 font-mono text-[13px] text-[#17171a]">
              {["run 1", "run 2", "run 3"].map((r) => (
                <div key={r} className="flex items-center justify-between gap-2 rounded-xl bg-[#f5f4f0] px-3 py-2">
                  <span className="text-[#8e8d88]">{r}</span>
                  <span>42a9e83de85e…</span>
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-[#00a651]" aria-hidden><path d="m3.5 8.5 3 3 6-7" {...SVG} /></svg>
                </div>
              ))}
              <p className="font-sans text-xs text-[#6b6a65]">Seed 42 dataset hash, rebuilt three times.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

// ---- How it works ----
const STEPS = [
  { t: "Seed a business dataset", b: "Orders, refunds, regions, two currencies and late-night timestamps, generated from a seed. Ground truth is computed twice, in pandas and in SQL." },
  { t: "Generate a task with a trap", b: "A plain requirement (“add monthly revenue by region”), a reference patch, a buggy trap patch, visible tests and hidden answers. Only tasks that clear the gates are kept." },
  { t: "Let the agent build it", b: "A coding agent edits a real dashboard repo in a sandbox. We apply its patch, run the tests, and render the chart it produced." },
  { t: "Attribute the failure", b: "The code oracle checks the plotted numbers and design; a vision model reads the chart. Each attempt is labelled pass, wrote wrong, designed misleadingly or read wrong." },
];

function Visual({ n }: { n: number }) {
  const card = "w-full max-w-[420px] rounded-[24px] bg-white p-5 shadow-[0_18px_50px_rgba(0,60,30,0.12)] ring-1 ring-black/5";
  if (n === 0)
    return (
      <div className={card}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8e8d88]">orders_seed42.parquet</p>
        <table className="mt-3 w-full text-left text-[13px]">
          <thead className="text-[11px] text-[#8e8d88]"><tr><th className="pb-1 font-medium">region</th><th className="pb-1 font-medium">amount</th><th className="pb-1 font-medium">cur</th><th className="pb-1 font-medium">refund</th></tr></thead>
          <tbody className="font-mono">
            {[["North", "1,240", "INR", "—"], ["East", "18.50", "USD", "—"], ["South", "980", "INR", "120"], ["West", "2,115", "INR", "null"]].map((r) => (
              <tr key={r[0]} className="border-t border-[#eee]">{r.map((c, i) => <td key={i} className={`py-1.5 ${c === "USD" || c === "null" ? "text-[#c4373b]" : ""}`}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-[#8e8d88]">Planted: mixed currencies, null refunds, cancellations, midnight orders.</p>
      </div>
    );
  if (n === 1)
    return (
      <div className={card}>
        <div className="flex items-center justify-between"><p className="text-sm font-semibold">tc_198d5abb</p><span className="rounded-full bg-[#e6f7ec] px-2.5 py-1 text-xs font-semibold text-[#00602f]">accepted</span></div>
        <p className="mt-3 text-[15px] leading-snug">Add a <code className="rounded bg-[#f3f2ee] px-1">monthly_revenue_by_region</code> grouped bar chart.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["G1 ref passes", "G2 trap caught", "G3 old tests", "G4 no flake", "G5 seed hash", "G6 spec states it", "G7 mutants caught", "G8 unique"].map((g) => (
            <span key={g} className="inline-flex items-center gap-1 rounded-full bg-[#f3f2ee] px-2.5 py-1 text-[11px] font-semibold text-[#55544f]">
              <svg viewBox="0 0 16 16" className="h-3 w-3 text-[#00a651]" aria-hidden><path d="m3.5 8.5 3 3 6-7" {...SVG} /></svg>{g}
            </span>
          ))}
        </div>
      </div>
    );
  if (n === 2)
    return (
      <div className={`${card} font-mono text-[12.5px]`}>
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8e8d88]">dashboard/charts.py</p>
        <pre className="mt-3 overflow-hidden whitespace-pre leading-relaxed">
          <span className="text-[#8e8d88]">@@ def build_chart(df, spec):</span>{"\n"}
          <span className="bg-[#fdecec] text-[#c4373b]">-  rev = d.amount - d.refund</span>{"\n"}
          <span className="bg-[#e6f7ec] text-[#00602f]">+  rev = d.amount - d.refund.fillna(0)</span>{"\n"}
          <span className="bg-[#e6f7ec] text-[#00602f]">+  rev *= d.currency.map(FX)</span>
        </pre>
        <p className="mt-3 font-sans text-xs text-[#8e8d88]">Sandboxed, no network. The agent sees the task and visible tests only.</p>
      </div>
    );
  return (
    <div className={card}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8e8d88]">Attempt verdict</p>
      <div className="mt-3 flex flex-col gap-2">
        {[["Series vs truth", "3 mismatches", "red"], ["Zero baseline", "ok", "green"], ["Vision read", "ok", "green"]].map(([k, v, t]) => (
          <div key={k} className="flex items-center justify-between rounded-xl border border-[#eee] px-3 py-2 text-sm">
            <span>{k}</span>
            <span className={`text-xs font-semibold ${t === "red" ? "text-[#c4373b]" : "text-[#00602f]"}`}>{v}</span>
          </div>
        ))}
      </div>
      <span className="mt-3 inline-block rounded-full bg-[#fdecec] px-3 py-1.5 text-xs font-semibold text-[#c4373b]">Wrote wrong</span>
    </div>
  );
}

export function Steps() {
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-[1200px] px-4 pb-24 md:px-8 md:pb-[140px] xl:px-0">
      <div className="mx-auto flex max-w-[720px] flex-col items-center gap-3.5 pb-12 text-center">
        <p className={SEC}>How it works</p>
        <h2 id="how-title" className="text-[32px] font-medium leading-[1.1] tracking-[-1px] md:text-[44px] md:tracking-[-1.4px]">From a seed to a verdict in four steps</h2>
        <p className="max-w-[560px] text-base leading-normal text-[#55544f] md:text-[17px]">One command runs the whole chain: generate, validate, evaluate, report.</p>
      </div>
      <ol className="flex flex-col gap-10 md:gap-6">
        {STEPS.map((st, i) => (
          <li key={st.t} className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
            <div className={`grid min-h-[300px] place-items-center rounded-[28px] bg-[linear-gradient(160deg,#e9f9ef,#cdf3dc)] p-6 ${i % 2 === 1 ? "md:order-2" : ""}`}>
              <Visual n={i} />
            </div>
            <div className="flex flex-col gap-4">
              <span className="grid size-10 place-items-center rounded-full bg-[#d6f4e2] text-[15px] font-semibold text-[#00602f]">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.8px] md:text-[36px] md:tracking-[-1.1px]">{st.t}</h3>
              <p className="max-w-[460px] text-base leading-relaxed text-[#55544f] md:text-[17px]">{st.b}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- Attribution: where the truth leaks ----
const BUCKETS: { name: string; q: string; ex: string; by: string; color: string; glyph: GlyphName; light: boolean }[] = [
  { name: "Wrote wrong", q: "The plotted numbers don't match the data.", ex: "Orders with no refund silently vanish from the sum.", by: "Series vs truth", color: "#e5484d", glyph: "code", light: true },
  { name: "Designed misleadingly", q: "The numbers are right, but the design distorts them.", ex: "Axis starts at 90, so a 2% dip looks like a crash.", by: "Design rules", color: "#e08a00", glyph: "axis", light: false },
  { name: "Read wrong", q: "The chart is right, but the vision model misreads it.", ex: "Says South beat North in May. It didn't.", by: "Reading oracle", color: "#3e63dd", glyph: "eye", light: false },
  { name: "Pass", q: "Right numbers, honest design, read correctly.", ex: "The chart you can send to the board.", by: "All three", color: "#00a651", glyph: "check", light: true },
];

export function Attribution() {
  return (
    <section id="attribution" aria-labelledby="attr-title" className="mx-auto max-w-[1200px] px-4 pb-24 md:px-8 md:pb-[140px] xl:px-0">
      <div className="flex flex-col gap-3.5 pb-10 md:flex-row md:items-start md:justify-between md:gap-12 md:pb-12">
        <h2 id="attr-title" className="max-w-[620px] text-[32px] font-medium leading-[1.1] tracking-[-1px] md:text-[44px] md:tracking-[-1.4px]">
          Three places the truth leaks
        </h2>
        <p className="max-w-[360px] text-base leading-normal text-[#55544f] md:pt-2 md:text-[15px]">
          Every attempt gets exactly one label, so you can see whether a model fails at the code, the design, or the reading.
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {BUCKETS.map((b) => (
          <li key={b.name}>
            <Link
              href="/dashboard/results"
              className={`group flex h-[210px] overflow-hidden rounded-[28px] transition-transform duration-150 active:scale-[0.99] md:h-[260px] ${b.light ? "bg-[#f5f4f0]" : "bg-[linear-gradient(150deg,#00602f,#00a651)]"}`}
            >
              <span aria-hidden className="relative grid h-full w-[34%] shrink-0 place-items-center bg-[linear-gradient(180deg,#4fd88c,#cdf3dc)] md:w-[180px]">
                <span className="absolute inset-x-0 bottom-0 h-1/3 bg-white/30 blur-xl" />
                <span className="relative grid h-20 w-20 place-items-center rounded-[26px] text-white shadow-[0_14px_30px_rgba(0,0,0,0.18)] transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.06] md:h-24 md:w-24" style={{ background: b.color }}>
                  <Glyph name={b.glyph} className="h-10 w-10 md:h-12 md:w-12" />
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-between p-5 md:p-6">
                <span className="flex flex-col gap-2">
                  <span className={`text-xl font-semibold tracking-[-0.4px] md:text-2xl ${b.light ? "text-[#17171a]" : "text-white"}`}>{b.name}</span>
                  <span className={`text-sm leading-normal md:text-base ${b.light ? "text-[#55544f]" : "text-white/85"}`}>{b.q}</span>
                  <span className={`text-[13px] italic leading-snug ${b.light ? "text-[#8e8d88]" : "text-white/70"}`}>e.g. {b.ex}</span>
                </span>
                <span className="flex items-end justify-between gap-3">
                  <span className="flex flex-col gap-0.5">
                    <span className={`text-[13px] ${b.light ? "text-[#55544f]" : "text-white/75"}`}>Detected by</span>
                    <span className={`text-lg font-semibold ${b.light ? "text-[#17171a]" : "text-white"}`}>{b.by}</span>
                  </span>
                  <span className="grid size-9 place-items-center rounded-full bg-white/90 text-[#17171a] transition-transform duration-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5">
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12 12 4M5.5 4H12v6.5" /></svg>
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---- Trap catalog ----
export type TrapCard = { key: string; title: string; kind: "data" | "design"; why: string; accepted: number; glyph: GlyphName };

export function Traps({ traps }: { traps: TrapCard[] }) {
  return (
    <section id="traps" aria-label="Trap catalog" className="bg-[#f5f4f0]">
      <div className="mx-auto max-w-[1200px] px-4 py-24 md:px-8 xl:px-0">
        <div className="flex flex-col gap-3.5 md:flex-row md:items-end md:justify-between md:gap-12">
          <div>
            <p className={SEC}>Trap catalog</p>
            <h2 className={H2}>Mistakes real dashboards make.</h2>
          </div>
          <p className="max-w-[380px] text-base leading-normal text-[#55544f]">
            Each trap is a one-line bug a careful analyst would catch and a hurried agent might not. Counts are tasks accepted in the current run.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {traps.map((t) => (
            <div key={t.key} className="flex flex-col gap-4 rounded-[28px] bg-white p-5 ring-1 ring-black/5">
              <div className="flex items-start justify-between gap-3">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${t.kind === "design" ? "bg-[#fff3df] text-[#b26d00]" : "bg-[#e6f7ec] text-[#00602f]"}`}>
                  <Glyph name={t.glyph} className="h-6 w-6" />
                </span>
                <span className="rounded-full bg-[#f5f4f0] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8e8d88]">{t.kind} trap</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold tracking-[-0.4px]">{t.title}</h3>
                <p className="mt-1.5 text-[15px] leading-normal text-[#55544f]">{t.why}</p>
              </div>
              <div className="mt-auto flex items-center justify-between rounded-[18px] bg-[#f5f4f0] px-4 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8e8d88]">Tasks accepted</span>
                <span className="text-lg font-semibold tabular-nums">{t.accepted}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---- FAQ ----
const FAQ = [
  ["What is TrueChart?", "A task factory for the Innodata AI Hackathon. It generates validated chart-building tasks from a dashboard codebase, runs AI agents on them, and verifies every result with code."],
  ["Why not use an LLM to grade the charts?", "A judge model can be fooled by the same misleading chart it is grading. Our answers come from the seeded dataset, and the plotted numbers are read straight from the figure object."],
  ["Is the data real?", "No. It is synthetic business data with planted awkward cases, so the true answer is always known. Results may differ on real dashboards, and we say so."],
  ["Which agents have been tested?", "The baseline agents (perfect, trap and do-nothing) run on every task to prove the harness works. Model agents such as Claude plug in through the same interface once API keys are set."],
  ["Can I reproduce a run?", "Yes. `make demo` rebuilds every task from the seed and re-runs the pipeline. Dataset, task and chart hashes must match exactly."],
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-24 md:px-6">
      <p className={SEC}>FAQs</p>
      <h2 className={H2}>Questions</h2>
      <div className="mt-8 divide-y divide-[#e4e2dd] border-y border-[#e4e2dd]">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium marker:hidden">
              {q}
              <span className="text-[#8e8d88] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-[#55544f]">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ---- Finale + footer ----
const COLS = [
  { title: "Dashboard", links: [["Overview", "/dashboard"], ["Validation funnel", "/dashboard/funnel"], ["Agent results", "/dashboard/results"], ["Task explorer", "/dashboard/tasks"]] },
  { title: "Learn", links: [["How it works", "#how"], ["Method", "/dashboard/method"], ["Trap catalog", "#traps"]] },
  { title: "Prior art", links: [["Misleading ChartQA", "https://arxiv.org/html/2503.18172v5"], ["PandasPlotBench", "https://arxiv.org/html/2412.02764v2"]] },
];

export function Finale() {
  return (
    <footer className="relative isolate overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#fdfdfc_0%,#cdf3dc_14%,#4fd88c_34%,#00a651_62%,#00602f_100%)]" />
      <div aria-hidden className="absolute -left-[10%] top-[24%] -z-10 h-40 w-[50%] rounded-full bg-white/30 blur-3xl" />
      <div aria-hidden className="absolute -right-[8%] top-[34%] -z-10 h-48 w-[45%] rounded-full bg-white/25 blur-3xl" />
      <div className="mx-auto flex max-w-[960px] flex-col items-center gap-5 px-4 pb-24 pt-[300px] text-center md:pb-[100px] md:pt-[420px]">
        <h2 className="text-[40px] font-semibold leading-[1.05] tracking-[-1.4px] text-[#fafaf9] [filter:drop-shadow(0_2px_12px_rgba(0,60,20,0.25))] md:text-[64px] md:tracking-[-2.2px]">
          Know where your charts lie.
        </h2>
        <p className="max-w-[460px] text-base leading-normal text-white/90 md:text-lg">Before you let AI build and read your business charts.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/dashboard" className="rounded-full bg-white px-7 py-3.5 text-[15px] font-semibold text-[#00602f] shadow-[0_10px_30px_rgba(0,60,20,0.25)]">Open the dashboard</Link>
          <Link href="/dashboard/tasks" className="rounded-full bg-white/15 px-7 py-3.5 text-[15px] font-semibold text-white ring-1 ring-white/40 backdrop-blur">Explore tasks</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 pb-12 text-white md:px-8 xl:px-0">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="flex flex-col gap-3">
            <span className="flex items-center gap-2.5"><Logo size={36} /><Wordmark className="text-[22px]" /></span>
            <p className="text-sm text-white/85">Where does the truth leak between data and decision?</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-12 md:gap-16">
            {COLS.map((c) => (
              <div key={c.title} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">{c.title}</h3>
                <ul className="flex flex-col gap-3">
                  {c.links.map(([label, href]) => (
                    <li key={label}>
                      <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className="text-sm text-white/85 transition-colors hover:text-white">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="max-w-3xl border-t border-white/25 pt-6 text-xs leading-relaxed text-white/75">
          Built for the Innodata AI Hackathon 2026. Synthetic data only. Numbers shown on this site come from the latest local run of the factory; no results are claimed beyond it.
        </p>
      </div>
    </footer>
  );
}
