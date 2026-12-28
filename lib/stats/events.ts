import type { FaqCategory } from "@/data/faq";
import { searchFaq } from "@/lib/faq-search";
import { FORM_STEPS, PICKS } from "@/lib/stats/form-steps";
import { cleanSearch } from "@/lib/stats/search";
import { DEPTH_PAGES, DEPTHS, STAT_PAGES, STAT_SERVICES, isClientKey, statHour, type StatKey, type StatPage, type StatService } from "@/lib/stats/stats";
import { CONTACT_KINDS, STAT_SOURCES, deviceOf, refineSource, type ContactKind, type StatSource } from "@/lib/stats/visitor";

/**
 * Хөтчийн илгээдэг үйлдлүүд (components/stats/track.ts). Сервер нэг бүрийг жагсаалттай тулгаж, өдрийн нийлбэрийн
 * түлхүүр болгоно: танихгүй утга юу ч нэмэхгүй. Төхөөрөмж, цаг, хариу олдсон эсэхийг сервер өөрөө тогтооно.
 */
export type StatEvent =
  /** Хуудас нээсэн: `f` — өмнөх хуудас (байхгүй бол зочлолтын эхлэл), `s` — эх сурвалж */
  | { t: "view"; p: StatPage; f?: StatPage; s?: StatSource }
  /** Илгээгээд төлбөрийн хуудас руу явсан — шинэ хуудас ачаалахыг хүлээхгүй */
  | { t: "go"; f: StatPage; p: StatPage }
  | { t: "start"; v: StatService; y?: string; s?: StatSource }
  /** Маягтын алхам: `f` давсан, `n` хүрсэн */
  | { t: "step"; v: StatService; f?: string; n?: string }
  | { t: "block"; v: StatService; n: string }
  | { t: "depth"; p: StatPage; d: number[] }
  | { t: "contact"; c: ContactKind; p?: StatPage }
  | { t: "search"; q: string }
  | { t: "faq"; q: string };

export interface EventContext {
  ua: string;
  now: Date;
  faq: FaqCategory[];
}

const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

/** Танихгүй, буруу хэлбэртэй бол null */
export function eventKeys(raw: unknown, ctx: EventContext): StatKey[] | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  if (e.t === undefined) return isClientKey(e.k) ? [e.k] : null;
  const page = (v: unknown): v is StatPage => oneOf(STAT_PAGES, v);
  switch (e.t) {
    case "view": {
      if (!page(e.p)) return null;
      if (e.f !== undefined) return page(e.f) ? [`view:${e.p}`, `go:${e.f}>${e.p}`] : null;
      const src = refineSource(oneOf(STAT_SOURCES, e.s) ? e.s : "direct", ctx.ua);
      return [`view:${e.p}`, `entry:${e.p}`, `src:${src}`, `dev:${deviceOf(ctx.ua)}`, `hour:${statHour(ctx.now)}`];
    }
    case "go":
      return page(e.f) && page(e.p) ? [`go:${e.f}>${e.p}`] : null;
    case "contact":
      return oneOf(CONTACT_KINDS, e.c) ? [`contact:${e.c}`, ...(page(e.p) ? [`contactat:${e.p}` as const] : [])] : null;
    case "depth": {
      const p = e.p;
      if (!oneOf(DEPTH_PAGES, p) || !Array.isArray(e.d)) return null;
      const reached = DEPTHS.filter((d) => (e.d as unknown[]).includes(d));
      return reached.length ? reached.map((d) => `depth:${p}:${d}` as const) : null;
    }
    case "search": {
      const text = typeof e.q === "string" ? cleanSearch(e.q) : null;
      return text ? [searchFaq(ctx.faq, text).length ? `search:${text}` : `miss:${text}`] : null;
    }
    case "faq":
      return typeof e.q === "string" && ctx.faq.some((c) => c.items.some((i) => i.q === e.q)) ? [`faq:${e.q}`] : null;
  }
  const svc = e.v;
  if (!oneOf(STAT_SERVICES, svc)) return null;
  const step = (v: unknown): v is string => FORM_STEPS[svc].some((s) => s.id === v);
  switch (e.t) {
    case "start":
      return [
        `${svc}:start`,
        ...(typeof e.y === "string" && PICKS[svc].has(e.y) ? [`pick:${svc}:${e.y}` as const] : []),
        // Эх сурвалжаа мэдэхгүй бол (хуудсаа дахин ачаалсан) огт тоолохгүй — «шууд» гэж худал бичихгүй
        ...(oneOf(STAT_SOURCES, e.s) ? [`srcstart:${refineSource(e.s, ctx.ua)}` as const] : []),
      ];
    case "step": {
      if ((e.f !== undefined && !step(e.f)) || (e.n !== undefined && !step(e.n))) return null;
      const keys: StatKey[] = [...(e.f !== undefined ? [`pass:${svc}:${e.f}` as const] : []), ...(e.n !== undefined ? [`reach:${svc}:${e.n}` as const] : [])];
      return keys.length ? keys : null;
    }
    case "block":
      return step(e.n) ? [`block:${svc}:${e.n}`] : null;
    default:
      return null;
  }
}
