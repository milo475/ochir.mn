import { getGomdolDeps } from "@/lib/gomdol/deps";
import { revise } from "@/lib/gomdol/service";
import { complaintInputZ, inputError } from "@/lib/gomdol/types";
import { CLOSED, errorResponse, json, readJson } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Нэг удаагийн үнэгүй засвар — төлсөн гомдолд (үйлчилгээ олон нийтэд хаалттай ч ажиллана) */
export async function POST(req: Request, { params }: { params: { token: string } }) {
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: CLOSED }, 503);
  const body = await readJson(req);
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  const p = complaintInputZ.safeParse(body);
  if (!p.success) return json({ error: inputError(p.error) }, 400);
  try {
    await revise(d, params.token, p.data);
    return json({ ok: true }, 202);
  } catch (e) {
    return errorResponse(e, "revise");
  }
}
