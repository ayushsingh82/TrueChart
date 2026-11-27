import { getFunnel, nice } from "@/lib/data";
import { PageHead, Panel } from "@/components/ui";

export default function FunnelPage() {
  const f = getFunnel();
  const max = f.stages[0]?.entered || 1;
  return (
    <>
      <PageHead title="Validation funnel" sub="Every generated task must clear these gates before an agent ever sees it." />
      <Panel title={`${f.accepted} of ${f.generated} tasks accepted`}>
        <div className="space-y-4 p-4">
          {f.stages.map((s) => (
            <div key={s.gate}>
              <div className="mb-1 flex justify-between text-sm">
                <span><span className="mr-2 font-mono text-xs" style={{ color: "var(--brand)" }}>{s.gate}</span>{s.name}</span>
                <span className="muted tabular-nums">{s.passed}/{s.entered}{s.failed ? ` · ${s.failed} rejected` : ""}</span>
              </div>
              <div className="h-3 rounded-full" style={{ background: "var(--line)" }}>
                <div className="h-3 rounded-full" style={{ width: `${(s.passed / max) * 100}%`, background: "var(--brand)" }} />
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="By trap">
          <table className="t"><thead><tr><th>Trap</th><th>Generated</th><th>Accepted</th></tr></thead>
            <tbody>{Object.entries(f.by_trap).map(([k, v]) => (<tr key={k}><td>{nice(k)}</td><td>{v.generated}</td><td>{v.accepted}</td></tr>))}</tbody></table>
        </Panel>
        <Panel title="Rejections">
          {f.rejections.length === 0 ? <p className="muted p-4 text-sm">No tasks were rejected in this run.</p> : (
            <table className="t"><thead><tr><th>Task</th><th>Gate</th><th>Reason</th></tr></thead>
              <tbody>{f.rejections.map((x, i) => (<tr key={i}><td className="font-mono text-xs">{x.task_id}</td><td>{x.gate}</td><td>{x.reason}</td></tr>))}</tbody></table>
          )}
        </Panel>
      </div>
    </>
  );
}
