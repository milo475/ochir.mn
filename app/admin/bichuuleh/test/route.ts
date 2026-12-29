import { errorResponse, json, readJson } from "@/app/api/bichuuleh/http";
import { isAdmin } from "@/lib/auth";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftInputError, draftInputZ } from "@/lib/bichuuleh/input";
import { createDraft, draftLibrary, freeOpen } from "@/lib/bichuuleh/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Админы туршилт: төлбөргүй, жинхэнэ AI (test=true). Олон нийтэд хаалттай үед ч ажиллана */
export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "Нэвтрээгүй" }, 401);
  const d = getDraftDeps();
  if (!d.configured) return json({ error: "ANTHROPIC_API_KEY / WIRE_API_KEY дутуу" }, 503);
  try {
    const lib = await draftLibrary(d, true);
    if (!lib.ready) return json({ error: `Хуулийн санд ${lib.missing.length} зүйл дутуу: ${lib.missing.slice(0, 12).join(", ")}` }, 503);
    const p = draftInputZ.safeParse(await readJson(req));
    if (!p.success) return json({ error: draftInputError(p.error) }, 400);
    if (p.data.type === "free" && !(await freeOpen(d))) return json({ error: "Бүх хуулийн сан хараахан дүүрээгүй байна (Админ → Гэрээ шалгалт → Хуулийн сан)" }, 503);
    const { id, token } = await createDraft(d, { input: p.data, test: true });
    return json({ id, token }, 201);
  } catch (e) {
    return errorResponse(e, "admin-test");
  }
}
