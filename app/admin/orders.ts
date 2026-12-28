import "server-only";
import type { OwedOrder } from "@/lib/admin/attention";
import { matchPaid, type FoundOrder, type PaidFind } from "@/lib/admin/find-paid";
import type { MoneyOrder } from "@/lib/admin/money";
import { draftConfig } from "@/lib/bichuuleh/config";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import type { DraftRecord } from "@/lib/bichuuleh/store";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import type { CheckRecord } from "@/lib/geree/store";
import { gomdolConfig } from "@/lib/gomdol/config";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import type { ComplaintRecord } from "@/lib/gomdol/store";
import { getReviewDeps } from "@/lib/huulch/deps";
import type { ReviewRecord } from "@/lib/huulch/store";
import type { PassRecord } from "@/lib/pass/store";
import { passStore } from "@/lib/pass/store-deps";
import { PAID_LABEL, type PaidService } from "@/lib/stats/labels";

/** Үйлчилгээний нэр — админд хаалга бүрээр */
export const SERVICE = PAID_LABEL;

/** Админы товчнууд аль сервис рүү очих вэ («Гэрээ хийсэн» нь gomdol-той нэг) */
export type ActionSvc = "geree" | "gomdol" | "bichuuleh" | "huulch" | "pass";
export const actionSvc = (s: PaidService): ActionSvc => (s === "margaan" ? "gomdol" : s);

type Owed = OwedOrder & Pick<CheckRecord | ComplaintRecord | DraftRecord, "deliveredAt" | "refundedAt" | "test">;
const LIMIT = 100;

/** Багцад «бичиг гарсан» гэж байхгүй: ашигласан эсэхийг эзэн тоогоор нь хараад буцаах эсэхээ шийднэ */
export const passRow = (r: PassRecord): Owed => ({
  svc: "pass",
  id: r.id,
  status: r.status,
  paidAt: r.paidAt,
  createdAt: r.createdAt,
  attempts: 0,
  resubmits: 0,
  error: r.error,
  priceMnt: r.priceMnt,
  deliveredAt: null,
  refundedAt: r.refundedAt,
  test: false,
});

const owedReview = (r: ReviewRecord): Owed => ({
  svc: "huulch",
  id: r.id,
  status: r.status,
  paidAt: r.paidAt,
  createdAt: r.createdAt,
  attempts: 0,
  resubmits: 0,
  error: r.error,
  priceMnt: r.priceMnt,
  deliveredAt: r.answeredAt,
  refundedAt: r.refundedAt,
  test: false,
});

/** Мөнгө төлсөн ч бичгээ аваагүй захиалгууд (бүх үйлчилгээнээс) */
export async function owedOrders(): Promise<Owed[]> {
  const [checks, complaints, drafts, reviews, passes] = await Promise.all([getDeps().store.listOwed(LIMIT), getGomdolDeps().store.listOwed(LIMIT), getDraftDeps().store.listOwed(LIMIT), getReviewDeps().store.listOwed(LIMIT), passStore().listOwed(LIMIT)]);
  const pick = (c: CheckRecord | ComplaintRecord | DraftRecord, svc: PaidService): Owed => ({
    svc,
    id: c.id,
    status: c.status,
    paidAt: c.paidAt,
    createdAt: c.createdAt,
    attempts: c.attempts,
    resubmits: c.resubmits,
    error: c.error,
    priceMnt: c.priceMnt,
    passId: c.passId,
    deliveredAt: c.deliveredAt,
    refundedAt: c.refundedAt,
    test: c.test,
  });
  return [...checks.map((c) => pick(c, "geree")), ...complaints.map((c) => pick(c, c.door === "signed" ? "margaan" : "gomdol")), ...drafts.map((c) => pick(c, "bichuuleh")), ...reviews.map(owedReview), ...passes.map(passRow)];
}

/** Төлсөн цаг, дүн, дугаараар нь хайна (бүх үйлчилгээнээс) */
export async function findPaidOrders(q: PaidFind): Promise<FoundOrder[]> {
  const [checks, complaints, drafts, reviews, passes] = await Promise.all([getDeps().store.listPaid(q.from), getGomdolDeps().store.listPaid(q.from), getDraftDeps().store.listPaid(q.from), getReviewDeps().store.listPaid(q.from), passStore().listPaid(q.from)]);
  return matchPaid([...checks.map((c) => ({ ...c, svc: "geree" as const })), ...complaints.map((c) => ({ ...c, svc: c.door === "signed" ? ("margaan" as const) : ("gomdol" as const) })), ...drafts.map((c) => ({ ...c, svc: "bichuuleh" as const })), ...reviews.map((c) => ({ ...c, svc: "huulch" as const })), ...passes.map((c) => ({ ...c, svc: "pass" as const }))], q);
}

export async function paidOrders(since: Date): Promise<MoneyOrder[]> {
  const [checks, complaints, drafts, reviews, passes] = await Promise.all([getDeps().store.listPaid(since), getGomdolDeps().store.listPaid(since), getDraftDeps().store.listPaid(since), getReviewDeps().store.listPaid(since), passStore().listPaid(since)]);
  const [cm, gm, dm] = [gereeConfig().model, gomdolConfig().model, draftConfig().model];
  return [
    ...checks.map((c): MoneyOrder => ({ ...c, svc: "geree", model: cm })),
    ...complaints.map(({ door, ...c }): MoneyOrder => ({ ...c, svc: door === "signed" ? "margaan" : "gomdol", model: gm })),
    ...drafts.map((c): MoneyOrder => ({ ...c, svc: "bichuuleh", model: dm })),
    ...reviews.map((c): MoneyOrder => ({ ...c, svc: "huulch", model: "" })),
    ...passes.map((c): MoneyOrder => ({ ...c, svc: "pass", model: "" })),
  ];
}
