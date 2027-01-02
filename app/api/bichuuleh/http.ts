import type { NextResponse } from "next/server";
import { json } from "@/app/api/gomdol/http";
import { DraftError } from "@/lib/bichuuleh/service";
import { WireApiError } from "@/lib/geree/wire";

export { json, readJson } from "@/app/api/gomdol/http";

export const CLOSED = "Гэрээ бичүүлэх үйлчилгээ одоогоор хаалттай байна.";
export const NOT_FOUND = "Гэрээ олдсонгүй";
export const PAUSED = "Энэ төрлийн бичгийн үндэслэл болсон хуульд өөрчлөлт орсон тул бид заалтуудаа шалгаж байна. Хуучирсан хуулиар бичиг гаргахгүйн тулд түр зогсоосон. Дараа дахин үзээрэй.";

/** Алдааны хариу — гэрээний агуулгагүй */
export function errorResponse(e: unknown, where: string): NextResponse {
  if (e instanceof DraftError && e.code === "paused") return json({ error: PAUSED }, 503);
  if (e instanceof DraftError) return e.code === "not_found" ? json({ error: NOT_FOUND }, 404) : json({ error: "Энэ үйлдлийг одоо хийх боломжгүй. Хуудсаа дахин ачаалаад үзээрэй." }, 409);
  if (e instanceof WireApiError) {
    console.warn(`[bichuuleh] ${where}: Wire ${e.status} ${e.code}`);
    return json({ error: "Уучлаарай, төлбөрийн систем түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу." }, 502);
  }
  console.error(`[bichuuleh] ${where}: ${e instanceof Error ? e.name : "error"}`);
  return json({ error: "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу." }, 500);
}
