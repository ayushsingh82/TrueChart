import { getResults, nice, pct, LABELS } from "@/lib/data";
import { PageHead, Panel, StackedBar, Legend } from "@/components/ui";

export default function ResultsPage() {
  const r = getResults();
  const agents = Object.keys(r);
  const traps = Array.from(new Set(agents.flatMap((a) => Object.keys(r[a].by_trap)))).sort();
  return (
    <>
      <PageHead title="Agent results" sub="Failure attribution per agent and per trap, with Wilson 95% confidence intervals." />
      <Panel title="Leaderboard">
        <table className="t"><thead><tr><th>Agent</th><th>n</th><th>Pass rate</th><th>95% CI</th><th>Outcomes</th><th>Cost</th><th>Latency</th></tr></thead>
          <tbody>{agents.map((a) => { const o = r[a].overall; return (
            <tr key={a}><td className="font-medium">{nice(a)}</td><td>{o.n}</td><td className="tabular-nums">{pct(o.pass_rate)}</td>
              <td className="muted tabular-nums">{pct(o.pass_ci95[0])} – {pct(o.pass_ci95[1])}</td>
              <td className="w-56"><StackedBar labels={o.labels} /></td><td className="tabular-nums">${o.cost_usd.toFixed(2)}</td><td className="tabular-nums">{o.mean_latency_s.toFixed(2)}s</td></tr>); })}</tbody></table>
        <Legend keys={Object.keys(LABELS)} />
      </Panel>
      <div className="mt-6">
        <Panel title="Pass rate by trap">
          <table className="t"><thead><tr><th>Trap</th>{agents.map((a) => <th key={a}>{nice(a)}</th>)}</tr></thead>
            <tbody>{traps.map((t) => (<tr key={t}><td className="font-medium">{nice(t)}</td>
              {agents.map((a) => { const b = r[a].by_trap[t]; if (!b) return <td key={a} className="muted">–</td>;
                const c = b.pass_rate >= 0.8 ? "var(--ok)" : b.pass_rate >= 0.4 ? "var(--warn)" : "var(--bad)";
                return (<td key={a}><span className="tabular-nums font-medium" style={{ color: c }}>{pct(b.pass_rate)}</span>
                  <span className="muted ml-2 text-xs tabular-nums">n={b.n} · {pct(b.pass_ci95[0])}–{pct(b.pass_ci95[1])}</span></td>); })}</tr>))}</tbody></table>
        </Panel>
      </div>
    </>
  );
}
