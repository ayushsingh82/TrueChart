import { connection } from "next/server";
import Link from "next/link";
import { getAudit, getFunnel, trapTitle } from "@/lib/data";
import { PageHead, Panel } from "@/components/ui";

export default async function FunnelPage() {
  await connection(); // reports change between runs: read them per request
  const f = getFunnel();
  const max = f.stages[0]?.entered || 1;
  const audit = getAudit();
  return (
    <>
      <PageHead eyebrow="Validation funnel" title={`${f.accepted} of ${f.generated} tasks accepted`} sub="Every generated task must clear these gates before an agent ever sees it." />
      <section className="card p-5 md:p-7">
        <ol className="relative flex flex-col">
          {/* Spine joining every step, behind the step badges. */}
          <span aria-hidden className="absolute bottom-6 left-[27px] top-6 w-px bg-[linear-gradient(180deg,#17171a33,#00a65199,#00602f)]" />

          <li className="relative flex items-center gap-4 py-2.5">
            <span className="z-10 grid size-14 shrink-0 place-items-center rounded-full bg-[#17171a] font-mono text-[11px] font-medium tracking-wider text-white ring-4 ring-white">IN</span>
            <span className="flex-1 text-[15px] font-light">Candidates generated</span>
            <span className="text-2xl font-light tabular-nums tracking-[-0.6px]">{f.generated}</span>
          </li>

          {f.stages.map((s, i) => {
            const kept = s.passed / Math.max(1, s.entered);
            const ofAll = s.passed / max;
            return (
              <li key={s.gate} className="relative flex items-center gap-4 py-2.5">
                <span className="z-10 grid size-14 shrink-0 place-items-center rounded-full bg-[var(--brand-tint)] font-mono text-xs font-medium text-[var(--brand-deep)] ring-4 ring-white">{s.gate}</span>
                <div className="min-w-0 flex-1 rounded-2xl px-4 py-3 transition-colors hover:bg-[#f8faf8]">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[15px] font-light first-letter:uppercase">{s.name}</p>
                    <p className="shrink-0 tabular-nums">
                      <span className="text-lg font-light tracking-[-0.4px]">{s.passed}</span>
                      <span className="text-xs font-light text-[#8e8d88]"> / {s.entered}</span>
                    </p>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#efeee9]">
                      <div className="lp-grow h-full origin-left rounded-full bg-[linear-gradient(90deg,#4fd88c,#00a651)]" style={{ width: `${ofAll * 100}%`, animationDelay: `${i * 0.08}s` }} />
                    </div>
                    <span className={`w-20 text-right text-[11px] font-light tabular-nums ${s.failed > 0 ? "text-[#c4373b]" : "text-[#8e8d88]"}`}>
                      {s.failed > 0 ? `${s.failed} rejected` : `${Math.round(kept * 100)}% kept`}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}

          <li className="relative flex items-center gap-4 pt-2.5">
            <span className="z-10 grid size-14 shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#00602f,#00a651)] font-mono text-[11px] font-medium tracking-wider text-white ring-4 ring-white">OUT</span>
            <div className="flex flex-1 items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(160deg,#00602f,#00a651)] px-4 py-3 text-white">
              <span className="text-[15px] font-light">Accepted into the benchmark</span>
              <span className="text-2xl font-light tabular-nums tracking-[-0.6px]">{f.accepted}</span>
            </div>
          </li>
        </ol>
      </section>
      <section className="mt-6 flex flex-wrap items-center gap-4 rounded-[24px] bg-white p-5 ring-1 ring-black/5">
        <span className="grid h-10 w-14 shrink-0 place-items-center rounded-full bg-[#17171a] font-mono text-xs font-medium text-white">G9</span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-normal">Human audit</p>
          <p className="text-[13px] font-light text-[#8e8d88]">
            {audit && audit.n
              ? `${audit.agreed} of ${audit.n} reviewed tasks judged fair (${Math.round(audit.agreement * 100)}% agreement), last saved ${audit.updated.slice(0, 10)}.`
              : "Not reviewed yet. A person checks a sample of accepted tasks by eye."}
          </p>
        </div>
        <Link href="/dashboard/audit" className="rounded-full bg-[var(--brand-tint)] px-4 py-2 text-xs font-medium text-[var(--brand-deep)]">{audit?.n ? "Continue audit" : "Start audit"} →</Link>
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="By trap">
          <table className="t"><thead><tr><th>Trap</th><th>Generated</th><th>Accepted</th></tr></thead>
            <tbody>{Object.entries(f.by_trap).map(([k, v]) => (<tr key={k}><td><Link href={`/dashboard/tasks?trap=${k}`} className="font-normal underline-offset-4 hover:text-[var(--brand-deep)] hover:underline">{trapTitle(k)} <span aria-hidden className="text-[var(--brand)]">→</span></Link></td><td className="font-light tabular-nums">{v.generated}</td><td className="font-light tabular-nums">{v.accepted}</td></tr>))}</tbody></table>
        </Panel>
        <Panel title="Rejections" sub="Tasks dropped and the gate that dropped them">
          {f.rejections.length === 0 ? (
            <div className="m-5 mt-2 rounded-[20px] bg-[var(--brand-tint)] p-5 text-sm font-light text-[var(--brand-deep)]">No tasks were rejected in this run. Every candidate passed every gate.</div>
          ) : (
            <table className="t"><thead><tr><th>Task</th><th>Gate</th><th>Reason</th></tr></thead>
              <tbody>{f.rejections.map((x, i) => (<tr key={i}><td className="font-mono text-xs">{x.task_id}</td><td>{x.gate}</td><td>{x.reason}</td></tr>))}</tbody></table>
          )}
        </Panel>
      </div>
    </>
  );
}
