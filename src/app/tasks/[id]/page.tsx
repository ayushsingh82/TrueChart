import { notFound } from "next/navigation";
import Link from "next/link";
import { getTasks, getTask, getAttempts, readRunFile, nice } from "@/lib/data";
import { PageHead, Panel, Badge } from "@/components/ui";

export function generateStaticParams() {
  return getTasks().map((t) => ({ id: t.id }));
}

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = getTask(id);
  if (!t) notFound();
  const attempts = getAttempts().filter((a) => a.task_id === id);
  return (
    <>
      <Link href="/tasks" className="muted mb-3 inline-block text-sm">← All tasks</Link>
      <PageHead title={nice(t.trap)} sub={`${t.id} · ${t.trap_kind} trap · ${nice(t.chart_type)}`} right={<Badge label={t.expected_label} />} />
      <Panel title="Requirement given to the agent"><p className="p-4 text-sm leading-6">{t.requirement}</p></Panel>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {attempts.map((a) => {
          const diff = readRunFile(id, a.agent, "patch.diff")?.toString() ?? "";
          const png = readRunFile(id, a.agent, "chart.png");
          return (
            <Panel key={a.agent} title={nice(a.agent)} action={<Badge label={a.label} />}>
              <div className="space-y-3 p-4">
                {png ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/chart/${id}/${a.agent}`} alt={`Chart by ${a.agent}`} className="w-full rounded-lg border" style={{ borderColor: "var(--line)", background: "#fff" }} /> : <div className="muted rounded-lg border p-6 text-center text-sm" style={{ borderColor: "var(--line)" }}>No chart produced</div>}
                <div className="flex flex-wrap gap-2 text-xs">
                  {a.code_oracle.series && <span className="rounded px-2 py-1" style={{ background: "var(--bg)" }}>data series: {a.code_oracle.series.match ? "match" : `${a.code_oracle.series.mismatches.length} mismatch`}</span>}
                  {a.code_oracle.design && Object.entries(a.code_oracle.design.checks).map(([k, v]) => (<span key={k} className="rounded px-2 py-1" style={{ background: "var(--bg)", color: v ? "var(--ok)" : "var(--bad)" }}>{v ? "✓" : "✗"} {nice(k)}</span>))}
                </div>
                {diff && <details><summary className="muted cursor-pointer text-xs">Patch ({diff.split("\n").length} lines)</summary><pre className="mt-2 max-h-72 overflow-auto rounded-lg p-3 font-mono text-xs" style={{ background: "var(--bg)" }}>{diff}</pre></details>}
              </div>
            </Panel>
          );
        })}
      </div>
      <div className="mt-6">
        <Panel title="Reading-oracle questions (ground truth)">
          <table className="t"><thead><tr><th>Question</th><th>Truth</th></tr></thead><tbody>{t.questions.map((q, i) => (<tr key={i}><td>{q.q}</td><td className="font-medium">{q.answer}</td></tr>))}</tbody></table>
        </Panel>
      </div>
    </>
  );
}
