import { NextResponse } from "next/server";
import { ServiceError } from "@/lib/geree/service";
import { WireApiError } from "@/lib/geree/wire";

/** Гэрээ шалгагчийн API-ийн нийтлэг хариу (гэрээний агуулгагүй) */
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const CLOSED = "Түр хаалттай";

export function errorResponse(e: unknown, where: string): NextResponse {
  if (e instanceof ServiceError) {
    if (e.code === "not_found") return json({ error: "Шалгалт олдсонгүй" }, 404);
    if (e.code === "bad_value") return json({ error: "Энэ утгыг хадгалж болсонгүй. Тоог зөвхөн цифрээр бичээрэй." }, 400);
    return json({ error: "Энэ үйлдлийг одоо хийх боломжгүй" }, 409);
  }
  if (e instanceof WireApiError) {
    console.warn(`[geree] ${where}: Wire ${e.status} ${e.code}`);
    return json({ error: "Уучлаарай, төлбөрийн систем түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу." }, 502);
  }
  console.error(`[geree] ${where}: ${e instanceof Error ? e.name : "error"}`);
  return json({ error: "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу." }, 500);
}
