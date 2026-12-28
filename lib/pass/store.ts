import type { PaidRow } from "@/lib/geree/store";
import type { PlanId } from "@/lib/pass/plans";

export type PassStatus = "AWAITING_PAYMENT" | "PAID" | "EXPIRED";

/** AI чатын эрх (DB). Бүртгэл устахад төлбөрийн мөр нь эзэнгүй (accountId null) үлдэнэ */
export interface PassRecord {
  id: string;
  accountId: string | null;
  plan: PlanId;
  status: PassStatus;
  priceMnt: number;
  wirePaymentId: string | null;
  wireCheckedAt: Date | null;
  paidAt: Date | null;
  startsAt: Date | null;
  endsAt: Date | null;
  /** Аль үеийн тоо `used`-д байгаа */
  period: number;
  used: number;
  /** Бүх үеийнх: 0 бол огт ашиглаагүй */
  usedTotal: number;
  refundedAt: Date | null;
  error: string | null;
  orderedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
export type PassPatch = Partial<Pick<PassRecord, "status" | "wirePaymentId" | "wireCheckedAt" | "paidAt" | "startsAt" | "endsAt" | "refundedAt" | "error" | "orderedAt">>;

export interface PassStore {
  create(i: { id: string; accountId: string; plan: PlanId; priceMnt: number; now: Date }): Promise<PassRecord>;
  getById(id: string): Promise<PassRecord | null>;
  update(id: string, patch: PassPatch): Promise<PassRecord>;
  /** Атомаар: төлөөгүй хэвээр байвал л */
  updateUnpaid(id: string, patch: PassPatch): Promise<PassRecord | null>;
  /** Төлсөн, буцаагаагүй, хугацаа нь дуусаагүй (хараахан эхлээгүй нь ч орно), дуусах дарааллаар */
  listLive(accountId: string, now: Date): Promise<PassRecord[]>;
  /** Төлбөр нь орж ирж болзошгүй захиалгууд */
  listPayable(since: Date, limit: number, accountId?: string): Promise<PassRecord[]>;
  /** Атомаар нэгийг тооцно. Үеийн тоо дууссан, буцаагдсан бол null */
  take(id: string, period: number, quota: number): Promise<PassRecord | null>;
  /** Хариу гараагүй: тооцсоноо буцаана */
  giveBack(id: string, period: number): Promise<void>;
  expireUnpaid(before: Date): Promise<void>;
  /** Эзэн шийдэх ёстой: таараагүй төлбөр, эзэнгүй болсон эрх */
  listOwed(limit: number): Promise<PassRecord[]>;
  listPaid(since: Date): Promise<(PaidRow & { status: PassStatus })[]>;
  /** Админд: сүүлд төлсөн нь эхэндээ */
  recent(limit: number): Promise<PassRecord[]>;
}

/** Төлсөн ч бүртгэл нь тэр хооронд устсан: ашиглах хүнгүй, эзэн буцаана */
export const ACCOUNT_GONE = "AccountGone";
