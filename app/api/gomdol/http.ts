import { NextResponse } from "next/server";
import { WireApiError } from "@/lib/geree/wire";
import { GomdolError } from "@/lib/gomdol/service";

/** Гомдол бичихийн API-ийн нийтлэг хариу (гомдлын агуулгагүй) */
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const CLOSED = "Түр хаалттай";

/** JSON бие — 20 КБ-аас том эсвэл буруу бол null */
export async function readJson(req: Request, max = 20_000): Promise<unknown> {
  try {
    const t = await req.text();
    if (t.length > max) return null;
    return JSON.parse(t) as unknown;
  } catch {
    return null;
  }
}

export function errorResponse(e: unknown, where: string): NextResponse {
  if (e instanceof GomdolError) {
    return e.code === "not_found" ? json({ error: "Гомдол олдсонгүй" }, 404) : json({ error: "Энэ үйлдлийг одоо хийх боломжгүй" }, 409);
  }
  if (e instanceof WireApiError) {
    console.warn(`[gomdol] ${where}: Wire ${e.status} ${e.code}`);
    return json({ error: "Уучлаарай, төлбөрийн систем түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу." }, 502);
  }
  console.error(`[gomdol] ${where}: ${e instanceof Error ? e.name : "error"}`);
  return json({ error: "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу." }, 500);
}
