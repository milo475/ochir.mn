import { NextResponse } from "next/server";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Харьцангуй хаягаар: Railway-ийн ард `req.url` дотоод хаягтай байдаг */
export const goTo = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

const MAX_BODY = 60_000;

/** Зөвхөн JSON: өөр сайтын маягтаар дуудуулахгүй (CORS preflight шаардана). Буруу бол null */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return null;
  try {
    const t = await req.text();
    const b: unknown = t.length > MAX_BODY ? null : JSON.parse(t);
    return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const LOGIN_FIRST = { error: "Уучлаарай, нэвтрэлт тань дууссан байна. Дахин нэвтэрнэ үү." };
export const BAD = { error: "Буруу хүсэлт" };
export const FAILED = { error: "Уучлаарай, болсонгүй. Хэсэг хугацааны дараа дахин оролдоно уу." };

/** Алдааны төрлийг л бичнэ: хүний мэдээлэл, агуулга лог руу орохгүй */
export function logged(where: string, e: unknown): void {
  console.error(`[${where}] ${e instanceof Error ? (/^Google\w+$/.test(e.message) ? e.message : e.name) : "error"}`);
}
