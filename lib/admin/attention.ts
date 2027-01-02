import { ACCOUNT_ERROR, ALERT_AT } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { orderNo } from "@/lib/order-no";
import { DOC_DELETED } from "@/lib/huulch/service";
import { ACCOUNT_GONE } from "@/lib/pass/store";
import type { PaidService } from "@/lib/stats/labels";

/** Админы «Анхаарах»: мөнгө төлсөн ч бичгээ хараахан аваагүй захиалгууд. Гэрээ, гомдлын агуулгагүй */
export interface OwedOrder {
  id: string;
  svc: PaidService;
  status: string;
  paidAt: Date | null;
  createdAt: Date;
  attempts: number;
  /** Хэрэглэгч хэдэн удаа үнэгүй дахин илгээсэн */
  resubmits: number;
  error: string | null;
  priceMnt: number;
  /** Багцаас эхлүүлсэн: мөнгө төлөөгүй */
  passId?: string | null;
}

/** mismatch — мөнгө орсон ч таараагүй; refund — авсан хүн нь алга болсон; stopped — эзэн шийднэ; delayed — өөрөө оролдсоор; lawyer — хуульч хариулаагүй; customer — хэрэглэгчийг хүлээж буй */
export const KINDS = ["mismatch", "refund", "stopped", "lawyer", "delayed", "customer"] as const;
export type AttentionKind = (typeof KINDS)[number];
export type AttentionItem = OwedOrder & { kind: AttentionKind; orderNo: string };

/** Хэвийн үед 2–5 минутад бэлэн болдог — үүнээс удсан бол харуулна */
const SLOW_MS = 10 * 60_000;

function kindOf(o: OwedOrder, now: Date): AttentionKind | null {
  if (!o.paidAt) return o.error === PAYMENT_MISMATCH ? "mismatch" : null;
  if (o.svc === "pass") return o.error === ACCOUNT_GONE ? "refund" : null;
  if (o.svc === "huulch") return "lawyer";
  if (o.status === "FAILED") return "stopped";
  if (o.status === "NEEDS_REUPLOAD" || o.status === "NEEDS_REVISION") return "customer";
  return o.attempts >= ALERT_AT || now.getTime() - o.paidAt.getTime() > SLOW_MS ? "delayed" : null;
}

/** Чухлаар нь, дотор нь удаан хүлээснээр нь эрэмбэлнэ */
export function attention(orders: OwedOrder[], now: Date): AttentionItem[] {
  const since = (o: OwedOrder) => (o.paidAt ?? o.createdAt).getTime();
  return orders
    .flatMap((o) => {
      const kind = kindOf(o, now);
      return kind ? [{ ...o, kind, orderNo: orderNo(o.id) }] : [];
    })
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || since(a) - since(b));
}

/** Алдааны нэрийг юу болсон, эзэн юу хийхээр нь тайлбарлана (систем өөрөө оролдох эсэхийг төрөл нь хэлнэ) */
export function explainError(error: string | null): string {
  if (!error) return "";
  if (error === PAYMENT_MISMATCH) return "Wire дээр мөнгө орсон ч дүн эсвэл дугаар нь захиалгатай таараагүй. Wire дээрх гүйлгээгээ шалгаарай.";
  if (error === ACCOUNT_GONE) return "Төлбөр орохоос өмнө хүн бүртгэлээ устгасан тул багц нь ашиглагдахгүй. Төлбөрийг нь буцаах эсэхээ шийднэ үү.";
  if (error === DOC_DELETED) return "Хариулахаас өмнө бичиг нь устсан тул хуульч хариулах боломжгүй. Төлбөрийг нь буцаах эсэхээ шийднэ үү.";
  if (error.startsWith(ACCOUNT_ERROR)) return "Anthropic-ийн түлхүүр, үлдэгдлээ шалгаарай. Засмагц захиалга өөрөө үргэлжилнэ.";
  if (error.startsWith("AiOutputError")) return "AI ашиглах боломжтой хариу өгөөгүй.";
  if (error.startsWith("LawChanged")) return "Энэ бичгийн эшилсэн хууль өөрчлөгдсөн эсвэл сангаас уншигдахгүй байна. «Гэрээ бичүүлэх», «Гомдол бичих» хуудаснаас аль заалт болохыг хараарай. Засмагц өөрөө үргэлжилнэ.";
  if (error.startsWith("LawLibrary")) return "Хуулийн сан дутуу байна. Гэрээ шалгалт хуудаснаас сангаа шинэчлээрэй.";
  if (/ (429|5\d\d)$/.test(error) || /Connection|Timeout/i.test(error)) return "Anthropic түр завгүй эсвэл холболт тасарсан.";
  return `Алдаа: ${error}.`;
}
