import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { deleteDraft, viewDraft } from "@/lib/bichuuleh/service";
import { NOT_FOUND, errorResponse, json } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const v = await viewDraft(getDraftDeps(), (await params).token);
    return v ? json(v) : json({ error: NOT_FOUND }, 404);
  } catch (e) {
    return errorResponse(e, "view");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const ok = await deleteDraft(getDraftDeps(), (await params).token);
    return ok ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }) : json({ error: NOT_FOUND }, 404);
  } catch (e) {
    return errorResponse(e, "delete");
  }
}
