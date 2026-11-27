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
  meta: Record<string, unknown>;
};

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
  pass: { text: "Pass", color: "var(--ok)" },
  wrote_wrong: { text: "Wrote wrong", color: "var(--bad)" },
  designed_misleadingly: { text: "Designed misleadingly", color: "var(--warn)" },
  read_wrong: { text: "Read wrong", color: "var(--info)" },
  no_chart: { text: "No chart", color: "var(--muted)" },
};
export const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
export const nice = (s: string) => s.replace(/_/g, " ");
