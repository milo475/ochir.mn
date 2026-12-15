import { NextResponse } from "next/server";
import { readJson } from "@/app/api/gomdol/http";
import { isAdmin } from "@/lib/auth";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint, libraryStatus } from "@/lib/gomdol/service";
import { complaintInputZ, inputError } from "@/lib/gomdol/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Админы «Туршилт»: Wire-гүйгээр шууд PAID гомдол үүсгэж жинхэнэ AI-аар бичүүлнэ (test=true).
 * Үйлчилгээ олон нийтэд хаалттай (GOMDOL_ENABLED биш) үед ч ажиллана. /admin доор тул админы cookie ирнэ.
 */
export async function POST(req: Request) {
  if (!isAdmin()) return json({ error: "Нэвтрээгүй" }, 401);
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: "ANTHROPIC_API_KEY / WIRE_API_KEY дутуу" }, 503);
  const lib = await libraryStatus(d, true);
  if (!lib.ready) return json({ error: `Хуулийн санд ${lib.missing.length} зүйл дутуу: ${lib.missing.slice(0, 12).join(", ")}` }, 503);
  const p = complaintInputZ.safeParse(await readJson(req));
  if (!p.success) return json({ error: inputError(p.error) }, 400);
  const { id, token } = await createComplaint(d, { input: p.data, test: true });
  return json({ id, url: `/gomdol/${token}` }, 201);
}
