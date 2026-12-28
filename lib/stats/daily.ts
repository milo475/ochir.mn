import { bumpSafe, statDay, type StatsStore } from "@/lib/stats/stats";

/** AI зардалтай үнэгүй үйлчилгээний өдрийн хязгаар: нэг хүн (хаяг, бүртгэл) ба бүгд нийт */
type Free = "zaalt" | "chat" | "talk" | "passtalk";

/** Хэн → өнөөдөр хэдэн удаа. Зөвхөн санах ойд, өдөр солигдоход арилна; хаяг хаана ч бичигдэхгүй */
interface Today {
  day: string;
  byWho: Map<string, number>;
  /** Энэ процессын эхлүүлсэн — тоолуур бичигдэхээс өмнөх давхцлыг барина */
  asked: number;
}
const todays = new WeakMap<StatsStore, Map<Free, Today>>();

export type Turn = { ok: true; left(): number; /** Хүний буруу биш алдаа: түүний оролдлогыг буцаана, нийт хязгаар хэвээр */ refund(): void } | { ok: false; reason: "person" | "full" | "failed" };

export async function takeTurn(stats: StatsStore, i: { service: Free; who: string; perPerson: number; cap: number; at: Date }): Promise<Turn> {
  const day = statDay(i.at);
  const all = todays.get(stats) ?? new Map<Free, Today>();
  todays.set(stats, all);
  let t = all.get(i.service);
  if (!t || t.day !== day) all.set(i.service, (t = { day, byWho: new Map(), asked: 0 }));
  const today = t;
  const used = () => today.byWho.get(i.who) ?? 0;
  const refund = () => void today.byWho.set(i.who, Math.max(0, used() - 1));
  if (used() >= i.perPerson) return { ok: false, reason: "person" };
  today.byWho.set(i.who, used() + 1);
  today.asked += 1;
  const giveBack = () => {
    today.asked -= 1;
    refund();
  };
  // Сервер дахин ассан ч өдрийн хязгаар хэвээр: тоог сангаас. Уншиж чадахгүй бол алдаа — хязгааргүй нээхгүй
  try {
    const saved = (await stats.range(day, day)).find((r) => r.key === `${i.service}:asked`)?.count ?? 0;
    if (Math.max(saved + 1, today.asked) > i.cap) {
      giveBack();
      await bumpSafe(stats, `${i.service}:full`, i.at);
      return { ok: false, reason: "full" };
    }
    await stats.bump(`${i.service}:asked`, day);
  } catch {
    giveBack();
    return { ok: false, reason: "failed" };
  }
  return { ok: true, left: () => Math.max(0, i.perPerson - used()), refund };
}
