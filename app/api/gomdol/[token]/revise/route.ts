import { getGomdolDeps } from "@/lib/gomdol/deps";
import { revise } from "@/lib/gomdol/service";
import { complaintInputV3Z, inputErrorV3 } from "@/lib/gomdol/v3/input";
import { OLD_PAGE, errorResponse, json, readJson } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Төлсөн бичгээ үнэгүй засах (үйлчилгээ олон нийтэд хаалттай ч ажиллана): шинэ бичиг шууд гарна */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await readJson(req);
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  if ((body as { v?: unknown }).v !== 3) return json({ error: OLD_PAGE }, 409);
  const p = complaintInputV3Z.safeParse(body);
  if (!p.success) return json({ error: inputErrorV3(p.error) }, 400);
  try {
    await revise(getGomdolDeps(), token, p.data);
    return json({ ok: true }, 202);
  } catch (e) {
    return errorResponse(e, "revise");
  }
}
