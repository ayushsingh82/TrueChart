"use client";

import { useState } from "react";

export type AuditItem = {
  id: string;
  trap: string;
  why: string;
  requirement: string;
  expected: string;
  perfectLabel: string | null;
  trapLabel: string | null;
  hasPerfect: boolean;
  hasTrap: boolean;
};

type Verdicts = Record<string, { agree: boolean; note: string }>;

export function AuditBoard({ items, initial }: { items: AuditItem[]; initial: Verdicts }) {
  const [verdicts, setVerdicts] = useState<Verdicts>(initial);
  const [status, setStatus] = useState<string>("");
  const done = items.filter((i) => verdicts[i.id]).length;
  const agreed = items.filter((i) => verdicts[i.id]?.agree).length;

  const set = (id: string, agree: boolean) =>
    setVerdicts((v) => ({ ...v, [id]: { agree, note: v[id]?.note ?? "" } }));
  const note = (id: string, text: string) =>
    setVerdicts((v) => (v[id] ? { ...v, [id]: { ...v[id], note: text } } : v));

  async function save() {
    setStatus("Saving…");
    const res = await fetch("/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ verdicts }),
    });
    setStatus(res.ok ? "Saved to reports/audit.json" : `Save failed (${res.status})`);
  }

  return (
    <>
      <div className="sticky top-16 z-20 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-full bg-white/90 px-5 py-3 shadow-[0_8px_30px_rgba(0,60,30,0.10)] ring-1 ring-black/5 backdrop-blur md:top-4">
        <div className="flex items-center gap-4 text-sm">
          <span className="font-semibold tabular-nums">{done}/{items.length} reviewed</span>
          <span className="text-[#8e8d88] tabular-nums">agreement {done ? `${((agreed / done) * 100).toFixed(0)}%` : "–"}</span>
          <div className="hidden h-2 w-40 overflow-hidden rounded-full bg-[#efeee9] sm:block">
            <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${(done / Math.max(1, items.length)) * 100}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          {status && <span className="text-xs text-[#55544f]">{status}</span>}
          <button onClick={save} disabled={!done} className="rounded-full bg-[#17171a] px-5 py-2 text-sm font-semibold text-white disabled:opacity-40">
            Save audit
          </button>
        </div>
      </div>

      <ol className="flex flex-col gap-5">
        {items.map((it, i) => {
          const v = verdicts[it.id];
          return (
            <li key={it.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">#{i + 1} · {it.trap}</p>
                  <p className="mt-1 max-w-3xl text-sm text-[#55544f]">{it.why}</p>
                </div>
                <span className="font-mono text-xs text-[#8e8d88]">{it.id}</span>
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-semibold text-[#55544f]">Requirement given to the agent</summary>
                <p className="mt-2 rounded-[14px] bg-[#f5f4f0] p-3 text-sm leading-relaxed">{it.requirement}</p>
              </details>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {[
                  ["Reference (should be right)", "perfect", it.hasPerfect, it.perfectLabel],
                  [`Trap (should be: ${it.expected.replace(/_/g, " ")})`, "trap", it.hasTrap, it.trapLabel],
                ].map(([title, agent, has, label]) => (
                  <figure key={agent as string} className="rounded-[18px] bg-[#f5f4f0] p-3">
                    <figcaption className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <span>{title as string}</span>
                      {label && <span className="text-[#8e8d88]">oracle: {(label as string).replace(/_/g, " ")}</span>}
                    </figcaption>
                    {has ? (
                      // eslint-disable-next-line @next/next/no-img-element -- chart PNG from the run folder
                      <img src={`/api/chart/${it.id}/${agent}`} alt={`${agent} chart`} className="w-full rounded-[12px] bg-white" loading="lazy" />
                    ) : (
                      <div className="grid h-40 place-items-center text-xs text-[#8e8d88]">No chart in this run</div>
                    )}
                  </figure>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-sm">Is this a fair task: the reference looks right and the trap shows the stated mistake?</span>
                <button onClick={() => set(it.id, true)} className={`rounded-full px-4 py-2 text-xs font-semibold ${v?.agree === true ? "bg-[var(--brand)] text-white" : "bg-[var(--brand-tint)] text-[var(--brand-deep)]"}`}>Agree</button>
                <button onClick={() => set(it.id, false)} className={`rounded-full px-4 py-2 text-xs font-semibold ${v?.agree === false ? "bg-[#e5484d] text-white" : "bg-[#fdecec] text-[#c4373b]"}`}>Disagree</button>
                {v && (
                  <input value={v.note} onChange={(e) => note(it.id, e.target.value)} placeholder="Note (optional)" className="min-w-48 flex-1 rounded-full bg-[#f5f4f0] px-4 py-2 text-xs outline-none ring-[var(--brand)] focus:ring-2" />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
