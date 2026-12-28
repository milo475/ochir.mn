import "server-only";
import type { OwedOrder } from "@/lib/admin/attention";
import { matchPaid, type FoundOrder, type PaidFind } from "@/lib/admin/find-paid";
import type { MoneyOrder } from "@/lib/admin/money";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import type { CheckRecord } from "@/lib/geree/store";
import { gomdolConfig } from "@/lib/gomdol/config";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import type { ComplaintRecord } from "@/lib/gomdol/store";
import type { StatService } from "@/lib/stats/stats";

/** Үйлчилгээний нэр — админд гурван хаалга гэж харна */
export const SERVICE: Record<StatService, string> = { geree: "Гэрээ шалгах", margaan: "Гэрээ хийсэн", gomdol: "Гэрээ хийгээгүй" };

type Owed = OwedOrder & Pick<CheckRecord | ComplaintRecord, "deliveredAt" | "refundedAt" | "test">;
const LIMIT = 100;

/** Мөнгө төлсөн ч бичгээ аваагүй захиалгууд (хоёр сангаас) */
export async function owedOrders(): Promise<Owed[]> {
  const [checks, complaints] = await Promise.all([getDeps().store.listOwed(LIMIT), getGomdolDeps().store.listOwed(LIMIT)]);
  const pick = (c: CheckRecord | ComplaintRecord, svc: StatService): Owed => ({
    svc,
    id: c.id,
    status: c.status,
    paidAt: c.paidAt,
    createdAt: c.createdAt,
    attempts: c.attempts,
    resubmits: c.resubmits,
    error: c.error,
    priceMnt: c.priceMnt,
    deliveredAt: c.deliveredAt,
    refundedAt: c.refundedAt,
    test: c.test,
  });
  return [...checks.map((c) => pick(c, "geree")), ...complaints.map((c) => pick(c, c.door === "signed" ? "margaan" : "gomdol"))];
}

/** Төлсөн цаг, дүн, дугаараар нь хайна (хоёр сангаас) */
export async function findPaidOrders(q: PaidFind): Promise<FoundOrder[]> {
  const [checks, complaints] = await Promise.all([getDeps().store.listPaid(q.from), getGomdolDeps().store.listPaid(q.from)]);
  return matchPaid([...checks.map((c) => ({ ...c, svc: "geree" as const })), ...complaints.map((c) => ({ ...c, svc: c.door === "signed" ? ("margaan" as const) : ("gomdol" as const) }))], q);
}

export async function paidOrders(since: Date): Promise<MoneyOrder[]> {
  const [checks, complaints] = await Promise.all([getDeps().store.listPaid(since), getGomdolDeps().store.listPaid(since)]);
  const [cm, gm] = [gereeConfig().model, gomdolConfig().model];
  return [
    ...checks.map((c): MoneyOrder => ({ ...c, svc: "geree", model: cm })),
    ...complaints.map(({ door, ...c }): MoneyOrder => ({ ...c, svc: door === "signed" ? "margaan" : "gomdol", model: gm })),
  ];
}
