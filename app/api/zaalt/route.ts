import { NextResponse } from "next/server";
import { isContractType } from "@/lib/geree/types";
import { CLAUSE_MAX, CLAUSE_MIN } from "@/lib/zaalt/clause";
import { PER_IP } from "@/lib/zaalt/config";
import { clauseOpen, getClauseDeps } from "@/lib/zaalt/deps";
import { checkClause } from "@/lib/zaalt/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

const SAY = {
  person: [`Та өнөөдөр ${PER_IP} заалт үнэгүй шалгуулсан байна. Маргааш дахин шалгуулж болно, эсвэл гэрээгээ бүтнээр нь шалгуулаарай.`, 429],
  full: ["Өнөөдрийн үнэгүй шалгалт дууссан байна. Маргааш дахин орж үзээрэй, эсвэл гэрээгээ бүтнээр нь шалгуулаарай.", 429],
  not_clause: ["Уучлаарай, энэ нь гэрээний заалт биш бололтой. Гэрээн дээрх заалтыг үгчлэн хуулж тавиад дахин оролдоно уу.", 422],
  failed: ["Уучлаарай, шалгаж чадсангүй. Хэсэг хугацааны дараа дахин оролдоно уу.", 502],
} as const;

/** Нэг заалтын үнэгүй шалгалт. Бичсэн текст, хариуг хадгалахгүй, лог бичихгүй */
export async function POST(req: Request) {
  // Өөр сайтаас манай хөтчөөр дамжуулж хязгаарыг дуусгахаас: зөвхөн JSON (CORS preflight шаардана)
  if (!req.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Буруу хүсэлт" }, 415);
  let body: { type?: unknown; text?: unknown; consent?: unknown } | null;
  try {
    const t = await req.text();
    body = t.length > 10_000 ? null : (JSON.parse(t) as typeof body);
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  const text = typeof body.text === "string" ? body.text.normalize("NFC").trim() : "";
  if (!isContractType(body.type)) return json({ error: "Гэрээний төрлөө сонгоно уу" }, 400);
  if (text.length < CLAUSE_MIN || text.length > CLAUSE_MAX) return json({ error: `Заалт ${CLAUSE_MIN}–${CLAUSE_MAX} тэмдэгт байна.` }, 400);
  if (body.consent !== true) return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
  if (!(await clauseOpen())) return json({ error: "Уучлаарай, үнэгүй шалгалт түр хаалттай байна." }, 503);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const r = await checkClause(getClauseDeps(), { ip, type: body.type, text });
  if (r.ok) return json({ answer: r.answer, left: r.left });
  const [error, status] = SAY[r.reason];
  return json({ error, reason: r.reason }, status);
}
