import { connection } from "next/server";
import Link from "next/link";
import { getTasks, getAttempts, nice, trapTitle, LABELS } from "@/lib/data";
import { PageHead, Panel, Badge, TaskLink } from "@/components/ui";

export default async function TasksPage({ searchParams }: PageProps<"/dashboard/tasks">) {
  await connection();
  const { trap } = await searchParams;
  const all = getTasks();
  const attempts = getAttempts();
  const traps = Array.from(new Set(all.map((t) => t.trap))).sort();
  const sel = typeof trap === "string" && traps.includes(trap) ? trap : null;
  const tasks = sel ? all.filter((t) => t.trap === sel) : all;
  const pill = (on: boolean) => `rounded-full px-3.5 py-2 text-xs font-normal transition-colors ${on ? "bg-[#17171a] text-white" : "bg-white text-[#55544f] ring-1 ring-black/5 hover:bg-black/5"}`;

  return (
    <>
      <PageHead eyebrow="Task explorer" title={`${all.length} validated tasks`} sub="Open one to compare each agent's chart, patch and oracle verdict." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/dashboard/tasks" className={pill(!sel)}>All traps</Link>
        {traps.map((t) => (
          <Link key={t} href={`/dashboard/tasks?trap=${t}`} className={pill(sel === t)}>{trapTitle(t)}</Link>
        ))}
      </div>
      <Panel title={sel ? trapTitle(sel) : "All tasks"} sub={`${tasks.length} task${tasks.length === 1 ? "" : "s"}`}>
        <table className="t">
          <thead><tr><th>Task</th><th>Trap</th><th>Seed</th><th>Chart</th><th>Expected failure</th><th>Agent outcomes</th></tr></thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td><TaskLink id={t.id} /></td>
                <td className="whitespace-nowrap font-normal">{trapTitle(t.trap)}<span className="ml-2 text-xs font-light text-[#8e8d88]">{t.trap_kind}</span></td>
                <td className="font-light tabular-nums">{t.seed}</td>
                <td className="whitespace-nowrap font-light">{nice(t.chart_type)}</td>
                <td><Badge label={t.expected_label} /></td>
                <td>
                  <div className="grid min-w-[330px] grid-cols-3 gap-1.5">
                    {attempts.filter((a) => a.task_id === t.id).map((a) => {
                      const l = LABELS[a.label] ?? { text: nice(a.label), color: "var(--muted)" };
                      return (
                        <span
                          key={a.agent}
                          title={`${nice(a.agent)}: ${l.text}`}
                          className="flex min-w-0 flex-col gap-1 overflow-hidden rounded-xl px-2.5 py-1.5 ring-1"
                          style={{ background: `color-mix(in srgb, ${l.color} 8%, white)`, ["--tw-ring-color" as string]: `color-mix(in srgb, ${l.color} 22%, transparent)` }}
                        >
                          <span className="truncate text-[10px] font-light uppercase tracking-[0.12em] text-[#8e8d88]">{nice(a.agent)}</span>
                          <span className="flex items-start gap-1.5 text-xs font-normal leading-tight" style={{ color: l.color }}>
                            <span className="mt-[5px] size-1.5 shrink-0 rounded-full" style={{ background: l.color }} />
                            {l.text}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
