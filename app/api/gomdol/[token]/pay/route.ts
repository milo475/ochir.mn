import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen, startPayment, viewByToken } from "@/lib/gomdol/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = getGomdolDeps();
  try {
    const v = await viewByToken(d, token);
    if (!v) return json({ error: "Гомдол олдсонгүй" }, 404);
    if (!(await gomdolOpen(d, v.door)).open) return json({ error: CLOSED }, 503);
    return json(await startPayment(d, token));
  } catch (e) {
    return errorResponse(e, "pay");
  }
}
