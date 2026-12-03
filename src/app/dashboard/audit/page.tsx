import { connection } from "next/server";
import { auditSample, getAttempts, getAudit, readRunFile, trapTitle, TRAP_INFO } from "@/lib/data";
import { PageHead } from "@/components/ui";
import { AuditBoard, type AuditItem } from "@/components/AuditBoard";

export default async function AuditPage() {
  await connection();
  const attempts = getAttempts();
  const label = (id: string, agent: string) => attempts.find((a) => a.task_id === id && a.agent === agent)?.label ?? null;
  const items: AuditItem[] = auditSample(30).map((t) => ({
    id: t.id,
    trap: `${trapTitle(t.trap)} · ${t.chart_type.replace(/_/g, " ")} · seed ${t.seed}`,
    why: TRAP_INFO[t.trap]?.why ?? "",
    requirement: t.requirement,
    expected: t.expected_label,
    perfectLabel: label(t.id, "perfect"),
    trapLabel: label(t.id, "trap"),
    hasPerfect: !!readRunFile(t.id, "perfect", "chart.png"),
    hasTrap: !!readRunFile(t.id, "trap", "chart.png"),
  }));
  const audit = getAudit();
  return (
    <>
      <PageHead
        eyebrow="Human audit · gate G9"
        title="Would a person agree with the task?"
        sub={`A fixed sample of ${items.length} accepted tasks, spread across traps. Look at both charts and mark whether the task is fair. Verdicts are saved to reports/audit.json and the agreement shows on the funnel.`}
      />
      <AuditBoard items={items} initial={audit?.verdicts ?? {}} />
    </>
  );
}
