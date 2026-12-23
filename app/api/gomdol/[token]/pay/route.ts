import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen, startPayment, viewByToken } from "@/lib/gomdol/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = getGomdolDeps();
  try {
    if (!(await gomdolOpen(d)).open) {
      return (await viewByToken(d, token)) ? json({ error: CLOSED }, 503) : json({ error: "Гомдол олдсонгүй" }, 404);
    }
    return json(await startPayment(d, token));
  } catch (e) {
    return errorResponse(e, "pay");
  }
}
