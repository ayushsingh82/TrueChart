import { getTasks, getAttempts, nice } from "@/lib/data";
import { PageHead, Panel, Badge, TaskLink } from "@/components/ui";

export default function TasksPage() {
  const tasks = getTasks();
  const attempts = getAttempts();
  return (
    <>
      <PageHead title="Task explorer" sub={`${tasks.length} validated tasks. Open one to compare agents' charts, diffs and oracle verdicts.`} />
      <Panel title="All tasks">
        <table className="t"><thead><tr><th>Task</th><th>Trap</th><th>Kind</th><th>Chart</th><th>Expected failure</th><th>Agent outcomes</th></tr></thead>
          <tbody>{tasks.map((t) => (
            <tr key={t.id}><td><TaskLink id={t.id} /></td><td className="font-medium">{nice(t.trap)}</td><td>{t.trap_kind}</td><td>{nice(t.chart_type)}</td>
              <td><Badge label={t.expected_label} /></td>
              <td><div className="flex flex-wrap gap-1">{attempts.filter((a) => a.task_id === t.id).map((a) => (<span key={a.agent} title={a.agent}><Badge label={a.label} /></span>))}</div></td></tr>))}</tbody></table>
      </Panel>
    </>
  );
}
