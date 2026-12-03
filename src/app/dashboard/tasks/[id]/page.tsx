import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getTask, getAttempts, readRunFile, nice, trapTitle, TRAP_INFO } from "@/lib/data";
import { PageHead, Panel, Badge, Chip } from "@/components/ui";

function Diff({ text }: { text: string }) {
  return (
    <pre className="mt-2 max-h-80 overflow-auto rounded-[16px] bg-[#fafaf7] p-3 font-mono text-[12px] leading-relaxed ring-1 ring-black/5">
      {text.split("\n").map((l, i) => (
        <div key={i} className={l.startsWith("+") && !l.startsWith("+++") ? "bg-[#e6f7ec] text-[#00602f]" : l.startsWith("-") && !l.startsWith("---") ? "bg-[#fdecec] text-[#c4373b]" : l.startsWith("@@") ? "text-[#8e8d88]" : ""}>
          {l || " "}
        </div>
      ))}
    </pre>
  );
}

export default async function TaskPage({ params }: PageProps<"/dashboard/tasks/[id]">) {
  await connection();
  const { id } = await params;
  const t = getTask(id);
  if (!t) notFound();
  const attempts = getAttempts().filter((a) => a.task_id === id);
  return (
    <>
      <Link href="/dashboard/tasks" className="mb-4 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#55544f] ring-1 ring-black/5 hover:bg-black/5">← All tasks</Link>
      <PageHead eyebrow={`${t.trap_kind} trap · ${nice(t.chart_type)} · seed ${t.seed}`} title={trapTitle(t.trap)} sub={TRAP_INFO[t.trap]?.why} right={<div className="flex flex-col items-end gap-2"><span className="font-mono text-xs text-[#8e8d88]">{t.id}</span><Badge label={t.expected_label} /></div>} />

      <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#00602f,#00a651)] p-6 text-white">
        <div aria-hidden className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/20 blur-2xl" />
        <p className="relative text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">Requirement given to the agent</p>
        <p className="relative mt-2 max-w-3xl text-[17px] leading-relaxed">{t.requirement}</p>
        <div className="relative mt-4 flex flex-wrap gap-2 font-mono text-[11px] text-white/80">
          <span className="rounded-full bg-white/15 px-2.5 py-1 ring-1 ring-white/25">dataset {t.hashes.dataset.slice(0, 12)}…</span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 ring-1 ring-white/25">task {t.hashes.task.slice(0, 12)}…</span>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {attempts.map((a) => {
          const diff = readRunFile(id, a.agent, "patch.diff")?.toString() ?? "";
          const png = readRunFile(id, a.agent, "chart.png");
          const s = a.code_oracle.series;
          return (
            <Panel key={a.agent} title={nice(a.agent)} sub={`${a.latency_s.toFixed(2)}s · $${a.cost_usd.toFixed(3)}`} action={<Badge label={a.label} />}>
              <div className="space-y-3 px-5 pb-5">
                {png ? (
                  // eslint-disable-next-line @next/next/no-img-element -- chart PNG from the run folder
                  <img src={`/api/chart/${id}/${a.agent}`} alt={`Chart by ${a.agent}`} className="w-full rounded-[16px] bg-white ring-1 ring-black/5" />
                ) : (
                  <div className="grid h-48 place-items-center rounded-[16px] bg-[#f5f4f0] text-sm text-[#8e8d88]">No chart produced</div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {s && <Chip tone={s.match ? "green" : "red"}>{s.match ? "✓ series match truth" : `✗ ${s.mismatches.length} values off`}</Chip>}
                  {a.code_oracle.design && Object.entries(a.code_oracle.design.checks).map(([k, v]) => <Chip key={k} tone={v ? "green" : "red"}>{v ? "✓" : "✗"} {nice(k)}</Chip>)}
                </div>
                {a.reading_oracle?.decision && a.reading_oracle.decision.n > 0 && (
                  <div className="overflow-hidden rounded-[16px] bg-[#f5f4f0]">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] uppercase tracking-[0.12em] text-[#8e8d88]">
                        <tr><th className="px-3 py-2 font-semibold">Question</th><th className="px-3 py-2 font-semibold">Truth</th><th className="px-3 py-2 font-semibold">As drawn</th>{a.reading_oracle.answers && <th className="px-3 py-2 font-semibold">{a.reading_oracle.reader}</th>}</tr>
                      </thead>
                      <tbody>
                        {t.questions.map((q) => {
                          const drawn = a.reading_oracle?.decision?.flipped.find((f) => f.q === q.q)?.as_drawn ?? q.answer;
                          const seen = a.reading_oracle?.answers?.find((x) => x.q === q.q)?.got;
                          const cell = (v: string) => <span className={`font-semibold ${v === q.answer ? "text-[var(--brand-deep)]" : "text-[#c4373b]"}`}>{v}</span>;
                          return (
                            <tr key={q.q} className="border-t border-black/5">
                              <td className="px-3 py-2 text-[#55544f]">{q.q.split("?")[0]}?</td>
                              <td className="px-3 py-2 font-semibold">{q.answer}</td>
                              <td className="px-3 py-2">{cell(drawn)}</td>
                              {a.reading_oracle?.answers && <td className="px-3 py-2">{seen ? cell(seen) : "–"}</td>}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {a.reading_oracle.decision.flips > 0 && <p className="border-t border-black/5 px-3 py-2 text-xs font-semibold text-[#c4373b]">Decision flip: {a.reading_oracle.decision.flips} of {a.reading_oracle.decision.n} answers change when read off this chart.</p>}
                  </div>
                )}
                {diff && (
                  <details>
                    <summary className="cursor-pointer text-xs font-semibold text-[#55544f]">Patch ({diff.split("\n").length} lines)</summary>
                    <Diff text={diff} />
                  </details>
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      <div className="mt-6">
        <Panel title="Reading-oracle questions" sub="Answers come from the dataset, never from a model">
          <table className="t">
            <thead><tr><th>Question</th><th>Truth</th></tr></thead>
            <tbody>{t.questions.map((q, i) => (<tr key={i}><td>{q.q}</td><td><Chip tone="green">{q.answer}</Chip></td></tr>))}</tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
