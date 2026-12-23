import { NextResponse } from "next/server";
import { readJson } from "@/app/api/gomdol/http";
import { isAdmin } from "@/lib/auth";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint, libraryStatus } from "@/lib/gomdol/service";
import { complaintInputZ, inputError, type ComplaintInputAny, type ComplaintType } from "@/lib/gomdol/types";
import { complaintInputV2Z, inputErrorV2 } from "@/lib/gomdol/v2/input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Админы «Туршилт»: Wire-гүйгээр шууд PAID гомдол үүсгэж жинхэнэ AI-аар бичүүлнэ (test=true).
 * Үйлчилгээ олон нийтэд хаалттай (GOMDOL_ENABLED биш) үед ч ажиллана. /admin доор тул админы cookie ирнэ.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "Нэвтрээгүй" }, 401);
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: "ANTHROPIC_API_KEY / WIRE_API_KEY дутуу" }, 503);
  const body = await readJson(req, 200_000);
  const signed = !!body && typeof body === "object" && (body as { door?: unknown }).door === "signed";
  const lib = await libraryStatus(d, true, signed ? "signed" : "none");
  if (!lib.ready) return json({ error: `Хуулийн санд ${lib.missing.length} зүйл дутуу: ${lib.missing.slice(0, 12).join(", ")}` }, 503);
  let input: ComplaintInputAny;
  // v2 (алхам алхмаар асуулт) — GOMDOL_V2 асаагүй үед ч админ туршиж болно
  if (body && typeof body === "object" && (body as { v?: unknown }).v === 2) {
    const p = complaintInputV2Z.safeParse(body);
    if (!p.success) return json({ error: inputErrorV2(p.error, (body as { type?: ComplaintType }).type) }, 400);
    input = p.data;
  } else {
    const p = complaintInputZ.safeParse(body);
    if (!p.success) return json({ error: inputError(p.error) }, 400);
    input = p.data;
  }
  // «Гэрээ хийсэн»: файлын оронд гэрээний текст (хуудас «---» мөрөөр) — уншилтгүй шууд бичнэ
  let transcript: { page: number; text: string; unreadable: number }[] | undefined;
  if (signed) {
    const text = (body as { contractText?: unknown }).contractText;
    const pages = typeof text === "string" ? text.split(/^\s*---\s*$/m).map((t) => t.trim()).filter(Boolean).slice(0, 20) : [];
    if (!pages.length) return json({ error: "«Гэрээ хийсэн» туршилтад гэрээний текст оруулна уу" }, 400);
    transcript = pages.map((t, i) => ({ page: i + 1, text: t, unreadable: 0 }));
  }
  const { id, token } = await createComplaint(d, { input, transcript, test: true });
  return json({ id, url: `/gomdol/${token}` }, 201);
}
