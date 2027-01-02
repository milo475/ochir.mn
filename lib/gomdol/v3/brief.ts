import { contextOf } from "@/lib/bichuuleh/compose";
import { mnt } from "@/lib/bichuuleh/text";
import { NO_PROGRESS, claimOf, letterOf, officeOf, outlook, stagesOf, type FlowInput, type PaperKey } from "@/lib/gomdol/v3/flow";

/** Хэргийн товч: төлөхөөс өмнөх үнэгүй хураангуй, бэлэн болсны дараах тайлан хоёрт ижил. Хуулийн тогтсон дүрмээр кодоор тооцно */
export interface Brief {
  /** Юу шаардах, дүнтэй нь */
  asks: string[];
  /** Хэд хэдэн мөнгөн шаардлагын нийлбэр; эд зүйлийн үнэ орохгүй */
  total: string | null;
  court: { name: string; why: string } | null;
  fee: string[];
  /** Бичгүүд, өгөх дарааллаар */
  papers: { key: PaperKey; title: string; text: string }[];
}

export const PAPER_TITLE: Record<PaperKey, string> = { letter: "Шаардах бичиг", office: "Гомдол", claim: "Нэхэмжлэл" };

/** Бичгээ өгөх байгууллага, хаяглах хэлбэрээр: «…комисст», «…хороонд» */
const officeName = (x: FlowInput): string | null => {
  const p = officeOf(x);
  return p && p.def.head!(contextOf(p.def, p.input)).to;
};

export function briefOf(x: FlowInput): Brief {
  const [o, to] = [outlook(x), officeName(x)];
  // Шаардах бичгээ өгсөн ч шүүхэд шууд гаргаж болохгүй бол хуулиар эхлээд байгууллагаар орно
  const given = claimOf(x, { ...NO_PROGRESS, given: true });
  const must = to && "why" in given && stagesOf(x).length ? given.why : null;
  const sums = o?.asks.flatMap((a) => a.sum ?? []) ?? [];
  return {
    asks: o?.asks.map((a) => (a.sum === null ? a.text : `${a.text}: ${mnt(a.sum)}`)) ?? [],
    total: sums.length > 1 ? mnt(sums.reduce((n, s) => n + s, 0)) : null,
    court: o?.court ? { name: o.court.name, why: o.courtWhy } : null,
    fee: !o ? [] : o.free ? [o.free] : o.fee === null ? ["Хэмжээг нь шүүгч тогтооно."] : [`${o.value === null ? "Ойролцоогоор" : `Нэхэмжлэлийн үнэ ${mnt(o.value)}. Үүнээс бодоход ойролцоогоор`} ${mnt(o.fee)}`, "Яг дүнг шүүх тогтооно. Нэхэмжлэл хангагдвал нөгөө талаас гаргуулна."],
    papers: [
      { key: letterOf(x).key, title: PAPER_TITLE.letter, text: "Нөгөө талдаа өгнө. Юу шаардаж, хэдий хугацаа өгснөө бичгээр үлдээнэ." },
      ...(to ? [{ key: "office" as const, title: PAPER_TITLE.office, text: `${to} өгнө. ${must ? "Хуулиар шүүхээс өмнө эхлээд энд ханддаг." : "Заавал биш, хүсвэл шүүхээс өмнө эндээс тусламж авч болно."}` }] : []),
      { key: "claim", title: PAPER_TITLE.claim, text: `Биелүүлэхгүй бол ${o?.court ? `${o.court.name}эд` : "шүүхэд"} өгнө.` },
    ],
  };
}
