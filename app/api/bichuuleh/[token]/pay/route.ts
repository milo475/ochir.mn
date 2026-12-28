import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftOpen, startPayment, viewDraft } from "@/lib/bichuuleh/service";
import { CLOSED, NOT_FOUND, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = getDraftDeps();
  try {
    if (!(await draftOpen(d)).open) return (await viewDraft(d, token)) ? json({ error: CLOSED }, 503) : json({ error: NOT_FOUND }, 404);
    return json(await startPayment(d, token));
  } catch (e) {
    return errorResponse(e, "pay");
  }
}
