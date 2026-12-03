import { Hero, type Summary } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { Attribution, Bento, Faq, Finale, Steps, Traps, type TrapCard } from "@/components/landing/Sections";
import { Statement } from "@/components/landing/Statement";
import { Playground } from "@/components/landing/Playground";
import type { GlyphName } from "@/components/landing/Glyph";
import { getAttempts, getFunnel, getResults, getTasks, TRAP_INFO, trapTitle } from "@/lib/data";

const TRAP_GLYPH: Record<string, GlyphName> = {
  null_refund_dropped: "refund",
  cancelled_included: "ban",
  no_fx: "coin",
  utc_month: "clock",
  truncated_axis: "axis",
  gross_not_net: "scale",
  log_axis_unlabelled: "line",
};

function load(): { s: Summary; traps: TrapCard[] } {
  try {
    const f = getFunnel();
    const r = getResults();
    const tasks = getTasks();
    const s: Summary = {
      generated: f.generated,
      accepted: f.accepted,
      gates: f.stages.length,
      traps: Object.keys(f.by_trap).length,
      agents: Object.keys(r).length,
      attempts: getAttempts().length,
      seeds: new Set(tasks.map((t) => t.seed)).size,
    };
    const traps = Object.entries(f.by_trap).map(([key, v]) => ({
      key,
      title: trapTitle(key),
      kind: TRAP_INFO[key]?.kind ?? "data",
      why: TRAP_INFO[key]?.why ?? "",
      accepted: v.accepted,
      glyph: TRAP_GLYPH[key] ?? "warn",
    }));
    return { s, traps };
  } catch {
    // No reports yet (fresh checkout): show the page with zeros.
    return { s: { generated: 0, accepted: 0, gates: 0, traps: 0, agents: 0, attempts: 0, seeds: 0 }, traps: [] };
  }
}

export default function Landing() {
  const { s, traps } = load();
  return (
    <div className="min-h-dvh bg-[#fdfdfc] font-sans text-[#17171a]">
      <Nav />
      <main>
        <Hero s={s} />
        <Statement
          lines={[
            ["An agent writes", { glyph: "code", tone: "dark" }, "the chart."],
            ["A model reads", { glyph: "eye", tone: "blue" }, "it back."],
            ["We check", { glyph: "check", tone: "green" }, "both against"],
            ["the real", { glyph: "bars", tone: "green" }, "numbers."],
          ]}
        />
        <Playground />
        <Bento s={s} />
        <Steps />
        <Attribution />
        <Traps traps={traps} />
        <Faq />
      </main>
      <Finale />
    </div>
  );
}
