import fs from "node:fs";
import path from "node:path";
import { getAudit, getTasks, type Audit } from "@/lib/data";

// Human audit (gate G9). Verdicts are written to reports/audit.json on the machine running the
// dashboard, so this only makes sense for a local `npm run dev` / `npm start`.
export async function GET() {
  return Response.json(getAudit());
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const raw = (body as { verdicts?: unknown })?.verdicts;
  if (!raw || typeof raw !== "object") return Response.json({ error: "missing verdicts" }, { status: 400 });

  const known = new Set(getTasks().map((t) => t.id));
  const verdicts: Audit["verdicts"] = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const agree = (v as { agree?: unknown })?.agree;
    const note = (v as { note?: unknown })?.note;
    if (!known.has(id) || typeof agree !== "boolean") continue;
    verdicts[id] = { agree, note: typeof note === "string" ? note.slice(0, 500) : "" };
  }
  const n = Object.keys(verdicts).length;
  const agreed = Object.values(verdicts).filter((v) => v.agree).length;
  const audit: Audit = { updated: new Date().toISOString(), n, agreed, agreement: n ? agreed / n : 0, verdicts };
  const out = path.join(process.cwd(), "reports", "audit.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(audit, null, 2));
  return Response.json(audit);
}
