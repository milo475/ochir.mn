import type { StatEvent } from "@/lib/stats/events";
import type { StatService } from "@/lib/stats/stats";

/**
 * Маягтын алхам бүрд хэдэн хүн хүрч, хэд нь цааш явсныг тоолно (нэг хуудас нээлтэд нэг тоологч). Алхам бүр нэг удаа;
 * буцаж засах нь тооцогдохгүй. Хадгалсан ноорогоос үргэлжлүүлбэл (`resumed`) тэр алхамд өмнө нь хүрчихсэн тул дахин
 * тоолохгүй — эс бөгөөс хуудсаа дахин ачаалсан нэг хүн хоёр удаа зогссон болж харагдана.
 */
export function createStepTracker(v: StatService, send: (e: StatEvent) => void) {
  const seen = new Set<string>();
  let last: { step: string; at: number } | null = null;
  const once = (kind: string, id: string) => {
    const k = `${kind}:${id}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  };

  return {
    /** Одоо `step` алхам дээр байна; `at` — дугаар нь */
    move(step: string, at: number, resumed: boolean) {
      const from = last;
      if (from?.step === step) return;
      last = { step, at };
      if (!from && resumed) {
        once("reach", step);
        return;
      }
      const f = from && at > from.at && once("pass", from.step) ? from.step : undefined;
      const n = once("reach", step) ? step : undefined;
      if (f || n) send({ t: "step", v, ...(f ? { f } : {}), ...(n ? { n } : {}) });
    },
    /** Энэ алхам дээр алдаа гарч зогссон */
    block(id: string) {
      if (once("block", id)) send({ t: "block", v, n: id });
    },
    /** Сүүлийн алхмыг давсан — амжилттай илгээсэн */
    finish(step: string) {
      if (once("pass", step)) send({ t: "step", v, f: step });
    },
  };
}
