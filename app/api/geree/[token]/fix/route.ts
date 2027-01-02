import { fixZ } from "@/lib/geree/check/fix";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { getDeps } from "@/lib/geree/deps";
import { fixCheck, switchRules } from "@/lib/geree/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Хүн тайлангийнхаа уншилтыг засах, тал, төрлөө солих. Төрөл солихоос бусад нь AI-гүй, шууд */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const text = await req.text();
  let body: unknown = null;
  try {
    body = text.length > 10_000 ? null : JSON.parse(text);
  } catch {
    /* доор 400 */
  }
  const fix = fixZ.safeParse(body);
  if (!fix.success) return json({ error: "Буруу хүсэлт" }, 400);
  const d = getDeps();
  try {
    if (fix.data.act !== "rules") return json(await fixCheck(d, token, fix.data));
    if (!d.configured) return json({ error: CLOSED }, 503);
    return json(await switchRules(d, token, fix.data.key as CheckKey), 202);
  } catch (e) {
    return errorResponse(e, "fix");
  }
}
