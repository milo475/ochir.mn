import { passDocs } from "@/lib/pass/docs";
import { memoryPassStore } from "@/lib/pass/store-memory";

/** «a» бүртгэлд 1 бичиг үлдсэн долоо хоногийн багц */
export async function onePass(now: () => Date) {
  const store = memoryPassStore();
  await store.create({ id: "p", accountId: "a", plan: "week", priceMnt: 49_000, quota: 50, docs: 1, now: now() });
  await store.update("p", { status: "PAID", paidAt: now(), startsAt: now(), endsAt: new Date(now().getTime() + 7 * 86_400_000) });
  return { pass: passDocs(store, now), used: async () => (await store.getById("p"))!.docsUsed };
}
