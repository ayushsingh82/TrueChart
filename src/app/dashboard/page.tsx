import { connection } from "next/server";
import Link from "next/link";
import { getFunnel, getResults, getTasks, getAttempts, pct, nice, LABELS, trapTitle } from "@/lib/data";
import { PageHead, Stat, Panel, PanelLink, StackedBar, CIBar, Legend, Tip } from "@/components/ui";

export default async function Overview() {
  await connection(); // reports change between runs: read them per request
  const f = getFunnel();
  const r = getResults();
  const tasks = getTasks();
  const attempts = getAttempts();
  const agents = Object.entries(r);
  const trapKeys = Object.keys(f.by_trap);
  const labelKeys = Object.keys(LABELS);
  const seeds = new Set(tasks.map((t) => t.seed)).size;
  const dataTraps = tasks.filter((t) => t.trap_kind === "data").length;
  const wrong = attempts.filter((a) => a.label === "wrote_wrong" && (a.reading_oracle?.decision?.n ?? 0) > 0);
  const flipped = wrong.filter((a) => (a.reading_oracle?.decision?.flips ?? 0) > 0).length;

  return (
    <>
      <PageHead eyebrow="Overview" title="Do AI agents build charts that tell the truth?" sub="Validated tasks, code oracles and failure attribution for the latest run." />

      <section className="relative mb-6 overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#00602f,#00a651_55%,#7fe0a7)] p-6 text-white md:p-8">
        <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/75">This run</p>
            <p className="mt-2 text-balance text-[28px] font-light leading-[1.2] tracking-[-0.8px] md:text-[36px]">
              {f.accepted} validated tasks across {trapKeys.length} traps and {seeds} seed{seeds === 1 ? "" : "s"}, {attempts.length} agent attempts.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/dashboard/results" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[var(--brand-deep)]">See results</Link>
              <Link href="/dashboard/tasks" className="rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold ring-1 ring-white/40">Explore tasks</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Accepted", `${f.accepted}/${f.generated}`],
              ["Gates", String(f.stages.length)],
              ["Agents", String(agents.length)],
              ["Rejected", String(f.rejections.length)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/15 px-4 py-3 ring-1 ring-white/25">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">{k}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Wrong charts that flip an answer" value={wrong.length ? pct(flipped / wrong.length) : "–"} hint={`${flipped} of ${wrong.length} wrote-wrong charts`} />
        <Stat label="Trap types" value={String(trapKeys.length)} hint={`${dataTraps} data · ${tasks.length - dataTraps} design tasks`} />
        <Stat label="Agent attempts" value={String(attempts.length)} hint={`${agents.length} agents incl. baselines`} />
        <Stat label="LLM judges" value="0" hint="every verdict comes from code" tone="green" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Outcome mix by agent" sub="One label per attempt" action={<PanelLink href="/dashboard/results">Details</PanelLink>}>
          <Legend keys={labelKeys} />
          <div className="divide-y divide-[var(--line)] px-5 pb-2">
            {agents.map(([name, a]) => (
              <div key={name} className="py-4">
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <AgentDot name={name} />
                    <span className="text-[15px] font-normal capitalize tracking-[-0.2px]">{nice(name)}</span>
                  </span>
                  <span className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-[22px] font-light leading-none tracking-[-0.6px]">{pct(a.overall.pass_rate)}</span>
                    <span className="text-xs font-light text-[#8e8d88]">pass · n={a.overall.n}</span>
                  </span>
                </div>
                <StackedBar labels={a.overall.labels} href={(l) => `/dashboard/tasks?agent=${name}&label=${l}`} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Pass rate with 95% CI" sub="Wilson interval; the dot is the observed rate">
          <div className="divide-y divide-[var(--line)] px-5 pb-2">
            {agents.map(([name, a]) => (
              <div key={name} className="py-4">
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <AgentDot name={name} />
                    <span className="text-[15px] font-normal capitalize tracking-[-0.2px]">{nice(name)}</span>
                  </span>
                  <span className="rounded-full bg-[#f5f4f0] px-2.5 py-1 text-xs font-light tabular-nums text-[#55544f]">
                    {pct(a.overall.pass_ci95[0])} – {pct(a.overall.pass_ci95[1])}
                  </span>
                </div>
                <CIBar rate={a.overall.pass_rate} ci={a.overall.pass_ci95} />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Tasks per trap" sub="Generated vs kept after every gate" action={<PanelLink href="/dashboard/funnel">Funnel</PanelLink>}>
          <table className="t">
            <thead><tr><th>Trap</th><th>Kind</th><th className="text-right">Generated</th><th className="text-right">Accepted</th><th className="w-1/3">Kept</th></tr></thead>
            <tbody>
              {trapKeys.map((k) => {
                const v = f.by_trap[k];
                const kind = tasks.find((t) => t.trap === k)?.trap_kind ?? "data";
                const design = kind === "design";
                const kept = v.accepted / Math.max(1, v.generated);
                return (
                  <tr key={k}>
                    <td>
                      <Link href={`/dashboard/tasks?trap=${k}`} className="group/row flex items-center gap-2.5 hover:text-[var(--brand-deep)]">
                        <span className={`size-2 rounded-full ${design ? "bg-[#e08a00]" : "bg-[var(--brand)]"}`} />
                        <span className="font-normal underline-offset-4 group-hover/row:underline">{trapTitle(k)}</span>
                        <span aria-hidden className="text-[var(--brand)] opacity-0 transition-opacity group-hover/row:opacity-100">→</span>
                      </Link>
                    </td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${design ? "bg-[#fff3df] text-[#b26d00]" : "bg-[var(--brand-tint)] text-[var(--brand-deep)]"}`}>{kind}</span></td>
                    <td className="text-right font-light tabular-nums">{v.generated}</td>
                    <td className="text-right font-light tabular-nums">{v.accepted}</td>
                    <td>
                      <span className="flex items-center gap-3">
                        <Tip className="flex flex-1" tip={<><span className="font-normal">{trapTitle(k)}</span><span className="mt-0.5 block tabular-nums text-white/70">{v.accepted} of {v.generated} kept after G1–G{f.stages.length}</span></>}>
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#efeee9]">
                            <span className={`block h-full rounded-full ${design ? "bg-[#e08a00]" : "bg-[var(--brand)]"}`} style={{ width: `${kept * 100}%` }} />
                          </span>
                        </Tip>
                        <span className="w-10 text-right text-xs font-light tabular-nums text-[#55544f]">{pct(kept)}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}

// Small coloured avatar per agent: green for perfect, red for trap, grey otherwise.
function AgentDot({ name }: { name: string }) {
  const n = name.toLowerCase();
  const c = n.includes("perfect") ? "#00a651" : n.includes("trap") ? "#e5484d" : n.includes("nothing") || n.includes("noop") ? "#8e8d88" : "#3e63dd";
  return (
    <span className="grid size-7 place-items-center rounded-full text-[11px] font-medium uppercase text-white" style={{ background: c }}>
      {nice(name).charAt(0)}
    </span>
  );
}
