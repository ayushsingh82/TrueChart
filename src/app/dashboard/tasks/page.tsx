import { connection } from "next/server";
import Link from "next/link";
import { getTasks, getAttempts, nice, trapTitle, LABELS } from "@/lib/data";
import { PageHead, Panel, Badge, TaskLink } from "@/components/ui";

export default async function TasksPage({ searchParams }: PageProps<"/dashboard/tasks">) {
  await connection();
  const { trap, agent, label } = await searchParams;
  const all = getTasks();
  const attempts = getAttempts();
  const traps = Array.from(new Set(all.map((t) => t.trap))).sort();
  const sel = typeof trap === "string" && traps.includes(trap) ? trap : null;
  // Optional agent/outcome filter, set by clicking a bar or cell elsewhere in the dashboard.
  const ag = typeof agent === "string" && attempts.some((a) => a.agent === agent) ? agent : null;
  const lb = typeof label === "string" && label in LABELS ? label : null;
  const hit = (id: string) => attempts.some((a) => a.task_id === id && (!ag || a.agent === ag) && (!lb || a.label === lb));
  const tasks = all.filter((t) => (!sel || t.trap === sel) && (!ag && !lb ? true : hit(t.id)));
  const keep = (extra: Record<string, string | null>) => {
    const q = new URLSearchParams();
    const merged = { trap: sel, agent: ag, label: lb, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    const qs = q.toString();
    return `/dashboard/tasks${qs ? `?${qs}` : ""}`;
  };
  const pill = (on: boolean) => `rounded-full px-3.5 py-2 text-xs font-normal transition-colors ${on ? "bg-[#17171a] text-white" : "bg-white text-[#55544f] ring-1 ring-black/5 hover:bg-black/5"}`;

  return (
    <>
      <PageHead eyebrow="Task explorer" title={`${all.length} validated tasks`} sub="Open one to compare each agent's chart, patch and oracle verdict." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={keep({ trap: null })} className={pill(!sel)}>All traps</Link>
        {traps.map((t) => (
          <Link key={t} href={keep({ trap: t })} className={pill(sel === t)}>{trapTitle(t)}</Link>
        ))}
      </div>
      {(ag || lb) && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--brand-tint)] px-4 py-3 text-sm font-light text-[var(--brand-deep)]">
          <span>Showing tasks where</span>
          {ag && <span className="rounded-full bg-white px-2.5 py-0.5 font-normal capitalize">{nice(ag)}</span>}
          {lb && <><span>got</span><Badge label={lb} /></>}
          <Link href={keep({ agent: null, label: null })} className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-normal text-[#55544f] ring-1 ring-black/5 hover:bg-black/5">Clear filter ×</Link>
        </div>
      )}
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
