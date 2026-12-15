import { getGomdolDeps } from "@/lib/gomdol/deps";
import { deleteComplaint, viewByToken } from "@/lib/gomdol/service";
import { errorResponse, json } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { token: string } };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const v = await viewByToken(getGomdolDeps(), params.token);
    return v ? json(v) : json({ error: "Гомдол олдсонгүй" }, 404);
  } catch (e) {
    return errorResponse(e, "view");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const ok = await deleteComplaint(getGomdolDeps(), params.token);
    return ok ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }) : json({ error: "Гомдол олдсонгүй" }, 404);
  } catch (e) {
    return errorResponse(e, "delete");
  }
}
