import { casesEnabled, getCasesStore } from "@/lib/cases/deps";
import { caseQuery, similarCases } from "@/lib/cases/similar";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { viewByToken } from "@/lib/gomdol/service";
import { isV2Result, isV3Input } from "@/lib/gomdol/types";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import { searchOf } from "@/lib/gomdol/v3/search";
import { errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NONE = { cases: [], share: null };

/** Хуучин маягтаар бичигдсэн бичигт */
const written = (r: ComplaintResultV2) => ({
  text: [r.summary, ...r.facts, ...r.letter.demands, r.letter.subject, ...r.legal.map((l) => l.claim)].join("\n"),
  laws: r.legal.map((l) => (l.paragraph ? `${l.law.articleId.split("-")[0]}-${l.paragraph}` : l.law.articleId)),
});

/** Бэлэн болсон гомдолд төстэй шүүхийн шийдвэрүүд. Гомдлын текст серверээс гадагш явахгүй, хадгалагдахгүй */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const v = await viewByToken(getGomdolDeps(), token);
    if (!v) return json({ error: "Гомдол олдсонгүй" }, 404);
    const by = v.status !== "DONE" || !v.result ? null : isV3Input(v.input) ? searchOf(v.input) : isV2Result(v.result) ? written(v.result) : null;
    if (!casesEnabled() || !by) return json(NONE);
    const q = caseQuery(v.type, by.text, by.laws);
    return json(q ? await similarCases(getCasesStore(), q) : NONE);
  } catch (e) {
    return errorResponse(e, "cases");
  }
}
