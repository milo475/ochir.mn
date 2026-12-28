import { casesEnabled, getCasesStore } from "@/lib/cases/deps";
import { caseQuery, similarCases } from "@/lib/cases/similar";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { viewByToken } from "@/lib/gomdol/service";
import { isV2Result } from "@/lib/gomdol/types";
import { errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NONE = { cases: [], share: null };

/** Бэлэн болсон гомдолд төстэй шүүхийн шийдвэрүүд. Гомдлын текст серверээс гадагш явахгүй, хадгалагдахгүй */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const v = await viewByToken(getGomdolDeps(), token);
    if (!v) return json({ error: "Гомдол олдсонгүй" }, 404);
    if (!casesEnabled() || v.status !== "DONE" || !isV2Result(v.result)) return json(NONE);
    const r = v.result;
    const text = [r.summary, ...r.facts, ...r.letter.demands, r.letter.subject, ...r.legal.map((l) => l.claim)].join("\n");
    const laws = r.legal.map((l) => (l.paragraph ? `${l.law.articleId.split("-")[0]}-${l.paragraph}` : l.law.articleId));
    const q = caseQuery(v.type, text, laws);
    return json(q ? await similarCases(getCasesStore(), q) : NONE);
  } catch (e) {
    return errorResponse(e, "cases");
  }
}
