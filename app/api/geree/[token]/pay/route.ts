import { getDeps } from "@/lib/geree/deps";
import { gereeOpen, startPayment, viewByToken } from "@/lib/geree/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: { token: string } }) {
  const d = getDeps();
  try {
    if (!(await gereeOpen(d)).open) {
      // Олдохгүй token-д 404, байгаа бол «Түр хаалттай»
      return (await viewByToken(d, params.token)) ? json({ error: CLOSED }, 503) : json({ error: "Шалгалт олдсонгүй" }, 404);
    }
    return json(await startPayment(d, params.token));
  } catch (e) {
    return errorResponse(e, "pay");
  }
}
