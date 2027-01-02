import { PAUSED, errorResponse, json, readJson } from "@/app/api/gomdol/http";
import { isAdmin } from "@/lib/auth";
import type { TranscriptPage } from "@/lib/geree/types";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint } from "@/lib/gomdol/service";
import { complaintInputV3Z, inputErrorV3 } from "@/lib/gomdol/v3/input";
import { kindProblems } from "@/lib/gomdol/v3/make";
import { citeName } from "@/lib/laws/cited";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** «Гэрээ хийсэн»: файлын оронд гэрээний текст (хуудас «---» мөрөөр) */
const pagesOf = (text: unknown): TranscriptPage[] =>
  typeof text === "string"
    ? text
        .split(/^\s*---\s*$/m)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20)
        .map((t, i) => ({ page: i + 1, text: t, unreadable: 0 }))
    : [];

/** Админы туршилт: төлбөргүй (test=true), олон нийтэд хаалттай үед ч ажиллана. «Гэрээ хийсэн» маргаанд гэрээг нь жинхэнэ AI уншина */
export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "Нэвтрээгүй" }, 401);
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: "WIRE_API_KEY дутуу" }, 503);
  try {
    const body = (await readJson(req, 200_000)) as { contractText?: unknown } | null;
    const p = complaintInputV3Z.safeParse(body);
    if (!p.success) return json({ error: inputErrorV3(p.error) }, 400);
    const bad = await kindProblems(d.library, p.data.kind, d.now(), true);
    if (bad.length) return json({ error: `${PAUSED} ${bad.map(citeName).join(", ")}` }, 503);
    if (p.data.door !== "signed") return json(await createComplaint(d, { input: p.data, test: true }), 201);
    if (!d.aiReady) return json({ error: "ANTHROPIC_API_KEY дутуу" }, 503);
    const transcript = pagesOf(body?.contractText);
    if (!transcript.length) return json({ error: "Гэрээний текстээ оруулна уу" }, 400);
    return json(await createComplaint(d, { input: p.data, transcript, test: true }), 201);
  } catch (e) {
    return errorResponse(e, "admin-test");
  }
}
