import { getGomdolDeps } from "@/lib/gomdol/deps";
import { deleteComplaint, viewByToken } from "@/lib/gomdol/service";
import { getReviewDeps } from "@/lib/huulch/deps";
import { wipeReview } from "@/lib/huulch/service";
import { errorResponse, json } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  try {
    const v = await viewByToken(getGomdolDeps(), token);
    return v ? json(v) : json({ error: "Гомдол олдсонгүй" }, 404);
  } catch (e) {
    return errorResponse(e, "view");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { token } = await params;
  try {
    const id = (await viewByToken(getGomdolDeps(), token))?.id;
    const ok = await deleteComplaint(getGomdolDeps(), token);
    if (ok && id) await wipeReview(getReviewDeps(), "gomdol", id);
    return ok ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }) : json({ error: "Гомдол олдсонгүй" }, 404);
  } catch (e) {
    return errorResponse(e, "delete");
  }
}
