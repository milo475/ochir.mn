import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftInputError, draftInputZ } from "@/lib/bichuuleh/input";
import { reviseDraft } from "@/lib/bichuuleh/service";
import { CLOSED, errorResponse, json, readJson } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Төлсөн гэрээний нөхцөлийг засах (олон нийтэд хаалттай үед ч ажиллана). `redraft: true` — AI-аар дахин найруулуулах */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const d = getDraftDeps();
  if (!d.configured) return json({ error: CLOSED }, 503);
  const body = await readJson(req);
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  const p = draftInputZ.safeParse(body);
  if (!p.success) return json({ error: draftInputError(p.error) }, 400);
  try {
    await reviseDraft(d, (await params).token, p.data, (body as { redraft?: unknown }).redraft === true);
    return json({ ok: true }, 202);
  } catch (e) {
    return errorResponse(e, "revise");
  }
}
