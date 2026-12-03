import { connection } from "next/server";
import { getResults, nice, pct, LABELS, trapTitle } from "@/lib/data";
import Link from "next/link";
import { PageHead, Panel, StackedBar, Legend, CIBar, Tip } from "@/components/ui";

const ATTR = ["wrote_wrong", "designed_misleadingly", "read_wrong"];

export default async function ResultsPage() {
  await connection(); // reports change between runs: read them per request
  const r = getResults();
  const agents = Object.keys(r);
  const traps = Array.from(new Set(agents.flatMap((a) => Object.keys(r[a].by_trap)))).sort();
  return (
    <>
      <PageHead eyebrow="Agent results" title="Where each agent's charts break" sub="Failure attribution per agent and per trap, with Wilson 95% confidence intervals." />
      <Panel title="Leaderboard" sub="Sorted by pass rate">
        <table className="t">
          <thead><tr><th>Agent</th><th>n</th><th>Pass rate</th><th className="w-48">95% CI</th><th className="w-56">Outcomes</th><th>Read accuracy</th><th>Cost</th><th>Latency</th></tr></thead>
          <tbody>
            {[...agents].sort((a, b) => r[b].overall.pass_rate - r[a].overall.pass_rate).map((a) => {
              const o = r[a].overall;
              return (
                <tr key={a}>
                  <td className="font-normal">{nice(a)}</td>
                  <td className="font-light tabular-nums">{o.n}</td>
                  <td className="text-lg font-light tracking-[-0.4px] tabular-nums">{pct(o.pass_rate)}</td>
                  <td><CIBar rate={o.pass_rate} ci={o.pass_ci95} /><p className="mt-1 text-[11px] font-light text-[#8e8d88] tabular-nums">{pct(o.pass_ci95[0])} – {pct(o.pass_ci95[1])}</p></td>
                  <td><StackedBar labels={o.labels} href={(l) => `/dashboard/tasks?agent=${a}&label=${l}`} /></td>
                  <td className="font-light tabular-nums">{o.read_accuracy == null ? <span className="text-[#b9b8b3]" title="No vision reader in this run">–</span> : pct(o.read_accuracy)}</td>
                  <td className="font-light tabular-nums">${o.cost_usd.toFixed(2)}</td>
                  <td className="font-light tabular-nums">{o.mean_latency_s.toFixed(2)}s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Legend keys={Object.keys(LABELS)} />
      </Panel>

      <div className="mt-6">
        <Panel title="Attribution matrix" sub="Share of attempts per trap that failed in each way">
          <table className="t">
            <thead><tr><th>Trap</th><th>Agent</th>{ATTR.map((k) => <th key={k}>{LABELS[k].text}</th>)}<th>Pass</th></tr></thead>
            <tbody>
              {traps.flatMap((t) =>
                agents.filter((a) => r[a].by_trap[t]).map((a, i) => {
                  const b = r[a].by_trap[t];
                  const cell = (k: string) => {
                    const v = (b.labels[k] ?? 0) / Math.max(1, b.n);
                    return (
                      <td key={k}>
                        <Tip tip={<><span className="font-normal">{LABELS[k].text}</span><span className="mt-0.5 block tabular-nums text-white/70">{nice(a)} on {trapTitle(t)}: {b.labels[k] ?? 0} of {b.n}</span>{v > 0 && <span className="mt-0.5 block text-[#4fd88c]">Click to see these tasks →</span>}</>}>
                          <Link
                            href={`/dashboard/tasks?trap=${t}&agent=${a}&label=${k}`}
                            className={`inline-block min-w-14 rounded-lg px-2 py-1 text-center text-xs font-normal tabular-nums transition-transform hover:scale-110 hover:shadow-md ${v ? "" : "pointer-events-none"}`}
                            style={{ background: v ? `color-mix(in srgb, ${LABELS[k].color} ${Math.round(12 + v * 60)}%, white)` : "#f5f4f0", color: v > 0.5 ? "#fff" : v ? LABELS[k].color : "#b9b8b3" }}
                          >
                            {pct(v)}
                          </Link>
                        </Tip>
                      </td>
                    );
                  };
                  return (
                    <tr key={`${t}-${a}`}>
                      <td className="font-normal">{i === 0 ? trapTitle(t) : ""}</td>
                      <td className="font-light text-[#55544f]">{nice(a)}</td>
                      {ATTR.map(cell)}
                      {cell("pass")}
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Does the bug change the answer?" sub="Share of charted attempts where reading the chart as drawn flips at least one of the task's questions (code-only, no model)">
          <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-3">
            {traps.map((t) => {
              const rows = agents.filter((a) => (r[a].by_trap[t]?.decision_flip_n ?? 0) > 0);
              return (
                <div key={t} className="rounded-[20px] bg-[#f5f4f0] p-4">
                  <p className="text-[15px] font-normal">{trapTitle(t)}</p>
                  <div className="mt-3 space-y-2.5">
                    {rows.length === 0 && <p className="text-xs text-[#8e8d88]">No charted attempts.</p>}
                    {rows.map((a) => {
                      const v = r[a].by_trap[t].decision_flip_rate ?? 0;
                      return (
                        <div key={a}>
                          <div className="mb-1 flex justify-between text-xs"><span className="font-light text-[#55544f]">{nice(a)}</span><span className="font-normal tabular-nums" style={{ color: v ? "#c4373b" : "#00602f" }}>{pct(v)}</span></div>
                          <div className="h-2 rounded-full bg-white"><div className="h-2 rounded-full" style={{ width: `${Math.max(v * 100, 2)}%`, background: v ? "#e5484d" : "#00a651" }} /></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Pass rate by trap">
          <table className="t">
            <thead><tr><th>Trap</th>{agents.map((a) => <th key={a}>{nice(a)}</th>)}</tr></thead>
            <tbody>
              {traps.map((t) => (
                <tr key={t}>
                  <td><Link href={`/dashboard/tasks?trap=${t}`} className="font-normal underline-offset-4 hover:text-[var(--brand-deep)] hover:underline">{trapTitle(t)}</Link></td>
                  {agents.map((a) => {
                    const b = r[a].by_trap[t];
                    if (!b) return <td key={a} className="muted">–</td>;
                    const c = b.pass_rate >= 0.8 ? "#00a651" : b.pass_rate >= 0.4 ? "#e08a00" : "#e5484d";
                    return (
                      <td key={a}>
                        <Link href={`/dashboard/tasks?trap=${t}&agent=${a}`} className="font-normal tabular-nums underline-offset-4 hover:underline" style={{ color: c }}>{pct(b.pass_rate)}</Link>
                        <span className="ml-2 text-xs font-light text-[#8e8d88] tabular-nums">n={b.n} · {pct(b.pass_ci95[0])}–{pct(b.pass_ci95[1])}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
