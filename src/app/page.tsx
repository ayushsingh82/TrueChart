import Link from "next/link";
import { getFunnel, getResults, getTasks, pct, nice, LABELS } from "@/lib/data";
import { PageHead, Stat, Panel, StackedBar, CIBar, Legend } from "@/components/ui";

export default function Overview() {
  const f = getFunnel();
  const r = getResults();
  const tasks = getTasks();
  const agents = Object.entries(r);
  const trapKeys = Object.keys(f.by_trap);
  const labelKeys = Object.keys(LABELS);
  return (
    <>
      <PageHead title="Overview" sub="Can AI agents build charts that are right, honest, and read correctly?" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Tasks accepted" value={`${f.accepted}/${f.generated}`} hint="passed every validation gate" />
        <Stat label="Trap types" value={String(trapKeys.length)} hint={`${tasks.filter((t) => t.trap_kind === "data").length} data · ${tasks.filter((t) => t.trap_kind !== "data").length} design`} />
        <Stat label="Agents evaluated" value={String(agents.length)} hint="incl. baselines" />
        <Stat label="Gate rejections" value={String(f.rejections.length)} hint={f.rejections.length ? "see funnel" : "none this run"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Outcome mix by agent" action={<Link href="/results" className="text-xs" style={{ color: "var(--brand)" }}>Details →</Link>}>
          <Legend keys={labelKeys} />
          <div className="space-y-4 px-4 pb-4">
            {agents.map(([name, a]) => (
              <div key={name}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{nice(name)}</span><span className="muted tabular-nums">pass {pct(a.overall.pass_rate)} · n={a.overall.n}</span></div>
                <StackedBar labels={a.overall.labels} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Pass rate with 95% CI">
          <div className="space-y-4 p-4">
            {agents.map(([name, a]) => (
              <div key={name}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{nice(name)}</span><span className="muted tabular-nums">{pct(a.overall.pass_ci95[0])} – {pct(a.overall.pass_ci95[1])}</span></div>
                <CIBar rate={a.overall.pass_rate} ci={a.overall.pass_ci95} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <div className="mt-6">
        <Panel title="Tasks per trap">
          <table className="t"><thead><tr><th>Trap</th><th>Generated</th><th>Accepted</th></tr></thead>
            <tbody>{trapKeys.map((k) => (<tr key={k}><td className="font-medium">{nice(k)}</td><td>{f.by_trap[k].generated}</td><td>{f.by_trap[k].accepted}</td></tr>))}</tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
