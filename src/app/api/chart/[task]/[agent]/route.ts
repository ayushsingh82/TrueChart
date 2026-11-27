import { readRunFile } from "@/lib/data";

export async function GET(_: Request, { params }: { params: Promise<{ task: string; agent: string }> }) {
  const { task, agent } = await params;
  const buf = readRunFile(task, agent, "chart.png");
  if (!buf) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(buf), { headers: { "content-type": "image/png", "cache-control": "no-store" } });
}
