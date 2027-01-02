import { PAUSED, errorResponse, json, readJson } from "@/app/api/bichuuleh/http";
import { isAdmin } from "@/lib/auth";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftInputError, draftInputZ } from "@/lib/bichuuleh/input";
import { closedTypes, createDraft } from "@/lib/bichuuleh/service";
import { citeName } from "@/lib/laws/cited";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Админы туршилт: төлбөргүй (test=true). Олон нийтэд хаалттай үед ч ажиллана */
export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "Нэвтрээгүй" }, 401);
  const d = getDraftDeps();
  if (!d.configured) return json({ error: "WIRE_API_KEY дутуу" }, 503);
  try {
    const p = draftInputZ.safeParse(await readJson(req));
    if (!p.success) return json({ error: draftInputError(p.error) }, 400);
    const shut = (await closedTypes(d, true)).find((c) => c.type === p.data.type && (!c.about || c.about === p.data.answers.about));
    if (shut || p.data.type === "free") return json({ error: shut ? `${PAUSED} ${shut.refs.map(citeName).join(", ")}` : PAUSED }, 503);
    const { id, token } = await createDraft(d, { input: p.data, test: true });
    return json({ id, token }, 201);
  } catch (e) {
    return errorResponse(e, "admin-test");
  }
}
