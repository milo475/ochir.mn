import { getGomdolDeps } from "@/lib/gomdol/deps";
import { revise } from "@/lib/gomdol/service";
import { complaintInputZ, inputError, type ComplaintInputAny, type ComplaintType } from "@/lib/gomdol/types";
import { complaintInputV2Z, inputErrorV2 } from "@/lib/gomdol/v2/input";
import { CLOSED, errorResponse, json, readJson } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Дутуу мэдээллээ нөхөх, эсвэл бэлэн бичгийг нэг удаа үнэгүй засуулах — төлсөн гомдолд (үйлчилгээ олон нийтэд хаалттай ч ажиллана) */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: CLOSED }, 503);
  const body = await readJson(req);
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  let input: ComplaintInputAny;
  if ((body as { v?: unknown }).v === 2) {
    const p = complaintInputV2Z.safeParse(body);
    if (!p.success) return json({ error: inputErrorV2(p.error, (body as { type?: ComplaintType }).type) }, 400);
    input = p.data;
  } else {
    const p = complaintInputZ.safeParse(body);
    if (!p.success) return json({ error: inputError(p.error) }, 400);
    input = p.data;
  }
  try {
    await revise(d, token, input);
    return json({ ok: true }, 202);
  } catch (e) {
    return errorResponse(e, "revise");
  }
}
