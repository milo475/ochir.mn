import { NextResponse } from "next/server";
import { PHONE_RE, QUESTION_MAX, ReviewError, orderReview, viewReview } from "@/lib/huulch/service";
import { getReviewDeps } from "@/lib/huulch/deps";
import type { ReviewKind } from "@/lib/huulch/store";
import { WireApiError } from "@/lib/geree/wire";

/** Бичгийн нууц линкээр: GET — хяналтын төлөв, хариу; POST — захиалж, төлбөрийн хаяг авах. Агуулга лог руу орохгүй */
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

interface Doc {
  id: string;
  status: string;
  deleteAt: string | null;
  inAccount: boolean;
}
/** Бичиг устах хүртэлх хугацаа; бүртгэлд хадгалсан нь өөрөө устахгүй */
const NEVER = "9999-12-31T00:00:00.000Z";
const until = (doc: Doc) => (doc.status !== "DONE" ? null : doc.inAccount ? NEVER : doc.deleteAt);
type Ctx = { params: Promise<{ token: string }> };

function parse(t: string): { question?: unknown; phone?: unknown; consent?: unknown } | null {
  try {
    return JSON.parse(t) as ReturnType<typeof parse>;
  } catch {
    return null;
  }
}

function failed(e: unknown): NextResponse {
  if (e instanceof ReviewError) return e.code === "closed" ? json({ error: "Уучлаарай, хуульчийн хяналт одоо захиалах боломжгүй байна." }, 503) : json({ error: "Энэ бичигт хяналт аль хэдийн захиалсан байна. Хуудсаа дахин ачаалж үзээрэй." }, 409);
  if (e instanceof WireApiError) {
    console.warn(`[huulch] Wire ${e.status} ${e.code}`);
    return json({ error: "Уучлаарай, төлбөрийн систем түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу." }, 502);
  }
  console.error(`[huulch] ${e instanceof Error ? e.name : "error"}`);
  return json({ error: "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу." }, 500);
}

export function reviewRoutes(kind: ReviewKind, find: (token: string) => Promise<Doc | null>) {
  return {
    async GET(_req: Request, { params }: Ctx) {
      try {
        const doc = await find((await params).token);
        if (!doc) return json({ error: "Бичиг олдсонгүй" }, 404);
        return json(await viewReview(getReviewDeps(), kind, doc.id, until(doc)));
      } catch (e) {
        return failed(e);
      }
    },
    async POST(req: Request, { params }: Ctx) {
      try {
        const doc = await find((await params).token);
        if (!doc) return json({ error: "Бичиг олдсонгүй" }, 404);
        const t = await req.text();
        const b = t.length > 10_000 ? null : parse(t);
        const question = typeof b?.question === "string" ? b.question.normalize("NFC").trim() : "";
        const phone = typeof b?.phone === "string" ? b.phone.replace(/[\s-]/g, "") : "";
        if (question.length < 10 || question.length > QUESTION_MAX) return json({ error: `Асуултаа 10–${QUESTION_MAX} тэмдэгтээр бичнэ үү` }, 400);
        if (!PHONE_RE.test(phone)) return json({ error: "Утасны дугаараа шалгана уу" }, 400);
        if (b?.consent !== true) return json({ error: "Зөвшөөрлөө тэмдэглэнэ үү" }, 400);
        return json(await orderReview(getReviewDeps(), { kind, refId: doc.id, deleteAt: until(doc), question, phone }));
      } catch (e) {
        return failed(e);
      }
    },
  };
}
