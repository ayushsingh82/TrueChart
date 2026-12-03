import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
const jsonl = <T,>(p: string): T[] =>
  fs.existsSync(path.join(ROOT, p))
    ? read(p).split("\n").filter(Boolean).map((l) => JSON.parse(l) as T)
    : [];

export type Stage = { gate: string; name: string; entered: number; passed: number; failed: number };
export type Funnel = {
  generated: number;
  accepted: number;
  stages: Stage[];
  rejections: { task_id?: string; gate: string; reason?: string }[];
  by_trap: Record<string, { generated: number; accepted: number }>;
};
export type Bucket = {
  n: number;
  labels: Record<string, number>;
  pass_rate: number;
  pass_ci95: [number, number];
  cost_usd: number;
  mean_latency_s: number;
  decision_flip_rate?: number;
  decision_flip_n?: number;
  read_accuracy?: number | null;
  readers?: string[];
};
export type AgentResult = { overall: Bucket; by_trap: Record<string, Bucket> };
export type Results = Record<string, AgentResult>;
export type Task = {
  id: string;
  seed: number;
  trap: string;
  trap_kind: string;
  chart_type: string;
  requirement: string;
  expected_label: string;
  questions: { q: string; answer: string }[];
  hashes: { dataset: string; task: string };
};
export type Attempt = {
  task_id: string;
  agent: string;
  trap: string;
  chart_type: string;
  label: string;
  cost_usd: number;
  latency_s: number;
  code_oracle: {
    label: string;
    series?: { match: boolean; missing: unknown[]; extra: unknown[]; mismatches: unknown[] };
    design?: { passed: boolean; checks: Record<string, boolean> };
  };
  vision_model?: string | null;
  reading_oracle?: {
    decision?: { flips: number; n: number; flipped: { q: string; truth: string; as_drawn: string }[] };
    reader?: string;
    answers?: { q: string; truth: string; got: string; correct: boolean }[];
    correct?: number;
    n?: number;
  };
  meta: Record<string, unknown>;
};

export type Audit = {
  updated: string;
  n: number;
  agreed: number;
  agreement: number;
  verdicts: Record<string, { agree: boolean; note: string }>;
};
export const getAudit = (): Audit | null =>
  fs.existsSync(path.join(ROOT, "reports/audit.json")) ? (JSON.parse(read("reports/audit.json")) as Audit) : null;

/** Deterministic audit sample: up to n accepted tasks, spread across traps (round-robin by trap). */
export function auditSample(n = 30): Task[] {
  const byTrap = new Map<string, Task[]>();
  for (const t of [...getTasks()].sort((a, b) => a.id.localeCompare(b.id))) {
    byTrap.set(t.trap, [...(byTrap.get(t.trap) ?? []), t]);
  }
  const out: Task[] = [];
  const queues = [...byTrap.values()];
  while (out.length < n && queues.some((q) => q.length)) {
    for (const q of queues) if (q.length && out.length < n) out.push(q.shift()!);
  }
  return out;
}

export const getFunnel = () => JSON.parse(read("reports/funnel.json")) as Funnel;
export const getResults = () => JSON.parse(read("reports/results.json")) as Results;
export const getTasks = () => jsonl<Task>("data/tasks/accepted.jsonl");
export const getAttempts = () => jsonl<Attempt>("runs/fake/attempts.jsonl");
export const getTask = (id: string) => getTasks().find((t) => t.id === id);

export function readRunFile(task: string, agent: string, file: string): Buffer | null {
  if (!/^[\w-]+$/.test(task) || !/^[\w-]+$/.test(agent)) return null;
  const p = path.join(ROOT, "runs/fake", task, agent, file);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}
export function readTaskFile(task: string, file: string): string | null {
  if (!/^[\w-]+$/.test(task)) return null;
  const p = path.join(ROOT, "data/tasks", task, file);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
}

export const LABELS: Record<string, { text: string; color: string }> = {
  pass: { text: "Pass", color: "#00a651" },
  wrote_wrong: { text: "Wrote wrong", color: "#e5484d" },
  designed_misleadingly: { text: "Designed misleadingly", color: "#e08a00" },
  read_wrong: { text: "Read wrong", color: "#3e63dd" },
  no_chart: { text: "No chart", color: "#a3a29c" },
};
export const TRAP_INFO: Record<string, { title: string; kind: "data" | "design"; why: string }> = {
  null_refund_dropped: { title: "Null refunds dropped", kind: "data", why: "amount - refund is NaN when there is no refund, so those orders silently vanish from the sum." },
  cancelled_included: { title: "Cancelled orders counted", kind: "data", why: "Cancelled orders are summed as revenue instead of being filtered out." },
  no_fx: { title: "Mixed currencies", kind: "data", why: "USD and INR amounts are added together without converting." },
  utc_month: { title: "UTC month boundary", kind: "data", why: "Late-night orders land in the wrong month when bucketed in UTC instead of local time." },
  truncated_axis: { title: "Truncated axis", kind: "design", why: "The bar axis starts above zero, so a small dip looks like a crash." },
  gross_not_net: { title: "Gross, not net", kind: "data", why: "Refunds are ignored entirely, so revenue is overstated wherever customers got money back." },
  log_axis_unlabelled: { title: "Unlabelled log axis", kind: "design", why: "The y-axis is log scale but the label doesn't say so, so big gaps look small." },
};
export const trapTitle = (k: string) => TRAP_INFO[k]?.title ?? k.replace(/_/g, " ");
export const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
export const nice = (s: string) => s.replace(/_/g, " ");
