import { PageHead, Panel } from "@/components/ui";
import { Glyph, type GlyphName } from "@/components/landing/Glyph";

const PIPE_ICONS: GlyphName[] = ["seed", "flask", "gate", "code", "eye", "check"];

const PIPE = [
  ["Seed", "Synthetic orders with planted edge cases; truth computed in pandas and checked in SQL."],
  ["Task", "Requirement + trap + reference patch + visible tests + hidden answers."],
  ["Gates", "Reference passes, trap is caught, old tests pass, no flake, seed rebuilds, rules state the fix, mutants caught, unique."],
  ["Sandbox", "Agent edits the demo repo; we apply its patch and render the chart."],
  ["Oracles", "Code oracle reads the figure. Reading oracle answers the task's questions off the chart: from the plotted numbers (free) and, with a key, from the PNG via a vision model."],
  ["Attribution", "One label per attempt: pass, wrote wrong, designed misleadingly, read wrong."],
];

const GATES = [
  ["G1", "Reference solution passes the tests"],
  ["G2", "Trap-injected solution is caught by the oracle (and still passes the visible tests)"],
  ["G3", "Existing repo tests still pass"],
  ["G4", "Repeat runs give identical results (no flakiness)"],
  ["G5", "Same seed rebuilds the same dataset and the same task hash"],
  ["G6", "Spec sufficiency: the requirement names everything the tests call, and BUSINESS_RULES.md states the rule that avoids the trap"],
  ["G7", "Oracle check: a differently written correct solution passes, and scaled series, swapped labels, shifted months, log and truncated axes injected into the reference are all caught"],
  ["G8", "Unique behaviour signature: no two tasks test the same thing"],
];

const LIMITS = [
  "Synthetic data only; results may differ on real dashboards.",
  "matplotlib only for now.",
  "Small task and model counts, so we report Wilson 95% intervals and do not generalise beyond them.",
  "Vision reading needs a model API key. Without one, runs use the figure reader, which reads plotted numbers exactly, so read-wrong cannot occur.",
  "The human audit (G9) is done on the Audit page and is only as large as the sample someone reviews.",
];

const GATE_SHORT = ["Reference passes", "Trap is caught", "No regressions", "No flakiness", "Seed rebuilds", "Spec is sufficient", "Mutants caught", "Unique behaviour"];

const CMD = [
  ["make setup", ""],
  ["make demo", "generate → validate → evaluate"],
  ["npm run dev", "dashboard at localhost:3000"],
  ["", ""],
  ["", "real agents (needs ANTHROPIC_API_KEY)"],
  [".venv/bin/python -m factory.cli evaluate \\", ""],
  ["  --agents perfect,do_nothing,trap,claude:<model> \\", ""],
  ["  --reader claude:<vision-model>", ""],
];

export default function MethodPage() {
  return (
    <>
      <PageHead eyebrow="Method" title="How a verdict is reached" sub="Each step is plain code you can re-run from a seed." />

      {/* Pipeline: six connected steps, the last one is the verdict. */}
      <ol className="relative grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {PIPE.map(([k, v], i) => {
          const last = i === PIPE.length - 1;
          return (
            <li
              key={k}
              className={`group relative flex flex-col gap-3 rounded-[24px] p-5 transition-transform duration-200 hover:-translate-y-0.5 ${
                last ? "bg-[linear-gradient(160deg,#00602f,#00a651)] text-white shadow-[0_14px_36px_rgba(0,96,47,0.25)]" : "bg-white ring-1 ring-black/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`grid size-10 place-items-center rounded-2xl ${last ? "bg-white/20 text-white ring-1 ring-white/30" : "bg-[var(--brand-tint)] text-[var(--brand-deep)]"}`}>
                  <Glyph name={PIPE_ICONS[i]} className="size-5" />
                </span>
                <span className={`font-mono text-xs font-light ${last ? "text-white/70" : "text-[#b0afa9]"}`}>{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="text-lg font-normal tracking-[-0.3px]">{k}</h3>
              <p className={`text-[13.5px] font-light leading-relaxed ${last ? "text-white/90" : "text-[#55544f]"}`}>{v}</p>
              {!last && (
                <span aria-hidden className="absolute -right-[11px] top-1/2 z-10 hidden size-5 -translate-y-1/2 place-items-center rounded-full bg-white text-[var(--brand)] ring-1 ring-black/5 xl:grid">
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel title="Validation gates" sub="A task is kept only if it clears all eight">
          <ol className="grid gap-2 p-4 sm:grid-cols-2">
            {GATES.map(([g, d], i) => (
              <li key={g} className="flex gap-3 rounded-2xl bg-[#f8f8f5] p-3.5 ring-1 ring-black/[0.03] transition-colors hover:bg-[var(--brand-tint)]">
                <span className="grid h-8 w-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(160deg,#00602f,#00a651)] font-mono text-xs font-medium text-white">{g}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-normal tracking-[-0.1px] text-[#17171a]">{GATE_SHORT[i]}</span>
                  <span className="mt-0.5 block text-[12.5px] font-light leading-snug text-[#6b6a65]">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="flex flex-col gap-6">
          <section className="overflow-hidden rounded-[24px] bg-[#111113] shadow-[0_18px_40px_rgba(0,0,0,0.18)] ring-1 ring-white/5">
            <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <span className="size-2.5 rounded-full bg-[#e5484d]" />
              <span className="size-2.5 rounded-full bg-[#e08a00]" />
              <span className="size-2.5 rounded-full bg-[#4fd88c]" />
              <span className="ml-2 text-[13px] font-light text-white/70">Reproduce this run</span>
            </header>
            <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.8]">
              {CMD.map(([c, note], i) => (
                <div key={i} className="min-h-[1em]">
                  {c && <><span className="select-none text-[#4fd88c]">{c.startsWith(" ") ? "  " : "$ "}</span><span className="text-white/90">{c.trimStart()}</span></>}
                  {note && <span className="text-white/35">{c ? "   " : ""}# {note}</span>}
                </div>
              ))}
            </pre>
          </section>

          <Panel title="Limitations" sub="What these results do not claim">
            <ul className="flex flex-col gap-2 p-4">
              {LIMITS.map((l) => (
                <li key={l} className="flex gap-3 rounded-2xl bg-[#fffaf0] p-3 text-[13.5px] font-light leading-snug text-[#55544f] ring-1 ring-[#e08a00]/10">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#fff3df] text-[#b26d00]"><Glyph name="warn" className="size-3.5" /></span>
                  {l}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
