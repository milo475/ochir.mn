import { getDeps } from "@/lib/geree/deps";
import { gereeOpen, startPayment, viewByToken } from "@/lib/geree/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = getDeps();
  try {
    if (!(await gereeOpen(d)).open) {
      // Олдохгүй token-д 404, байгаа бол «Түр хаалттай»
      return (await viewByToken(d, token)) ? json({ error: CLOSED }, 503) : json({ error: "Шалгалт олдсонгүй" }, 404);
    }
    return json(await startPayment(d, token));
  } catch (e) {
    return errorResponse(e, "pay");
  }
}
