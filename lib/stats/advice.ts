import type { Dashboard, FunnelStage, Metric } from "@/lib/stats/dashboard";
import { PAGE_LABEL, SERVICE_LABEL, SOURCE_LABEL } from "@/lib/stats/labels";
import { STAT_SERVICES } from "@/lib/stats/stats";

/**
 * «Товч дүгнэлт»: тоог энгийн үгээр, дараа нь юу хийхийг. Дүрмээр (AI биш) — тоо цөөн бол дүгнэлт гаргахгүй:
 * 5 хүний 3 нь гарсныг «60%» гэвэл эзнийг төөрөгдүүлнэ.
 */
export interface Advice {
  text: string;
  todo?: string;
}

/** Хувь, харьцаа хэлэхэд хамгийн бага тоо */
export const ENOUGH = 20;
const pct = (a: number, b: number) => Math.round((a / b) * 100);

function change(name: string, m: Metric): Advice | null {
  if (m.now === null || m.before === null || Math.max(m.now, m.before) < ENOUGH) return null;
  if (m.before === 0) return { text: `${name} ${m.now} болсон. Өмнөх ижил хугацаанд нэг ч байгаагүй.` };
  const d = pct(m.now - m.before, m.before);
  if (Math.abs(d) < 15) return { text: `${name} өмнөх хугацаатай ойролцоо байна: ${m.before} байсан, одоо ${m.now}.` };
  return { text: `${name} ${Math.abs(d)}% ${d > 0 ? "өссөн" : "буурсан"}: ${m.before} байсан, одоо ${m.now}.` };
}

export function advice(d: Dashboard, all: FunnelStage[]): Advice[] {
  const out: (Advice | null)[] = [change("Зочлолт", d.visits) ?? change("Маягт эхэлсэн тоо", d.started)];

  // Хамгийн олон хүн алдсан алхам — маягт бүрээс
  const worst = STAT_SERVICES.flatMap((svc) => d.steps[svc].filter((s) => s.reached >= ENOUGH).map((s) => ({ svc, ...s }))).sort((a, b) => b.left - a.left)[0];
  if (worst && pct(worst.left, worst.reached) >= 15) {
    const often = worst.blocked / worst.reached >= 0.3;
    out.push({
      text: `Маягт дээр хамгийн олон хүн «${SERVICE_LABEL[worst.svc]}»-ийн «${worst.label}» алхам дээр зогссон: ${worst.reached} удаа хүрснээс ${worst.left} нь цааш яваагүй (${pct(worst.left, worst.reached)}%).`,
      todo: often ? `Энд ${worst.blocked} удаа алдааны мэдэгдэл гарсан. Заавал бөглүүлэх эсэх, мэдэгдлийн үгийг эргэж хараарай.` : "Энэ алхам хэрэгтэй юу, тайлбар нь ойлгомжтой юу гэдгийг эргэж хараарай.",
    });
  }

  const page = d.exits.find((e) => e.seen >= ENOUGH && !e.page.endsWith("/*") && pct(e.left, e.seen) >= 40);
  if (page) out.push({ text: `Сайтаас хамгийн олон гарсан хуудас: «${PAGE_LABEL[page.page]}». ${page.seen} удаа нээснээс ${page.left} нь эндээс гарсан (${pct(page.left, page.seen)}%).`, todo: "Дараагийн алхам руу хөтлөх товч эхний дэлгэцэнд харагдаж байгаа эсэхийг утсан дээр шалгаарай." });

  const [, , created, paid] = all;
  if (created!.count >= ENOUGH && paid!.count / created!.count < 0.5)
    out.push({ text: `Төлбөрийн алхамд ${created!.count} удаа хүрснээс ${paid!.count} нь төлсөн.`, todo: "Үнэ, буцаалтын амлалт, юу авах нь төлбөрийн хуудсанд тодорхой байгаа эсэхийг шалгаарай." });

  const miss = d.misses.slice(0, 3).filter((x) => x.count >= 2);
  if (miss.length) out.push({ text: `Хайгаад хариу олоогүй үг: ${miss.map((x) => `«${x.label}» (${x.count})`).join(", ")}.`, todo: "Эдгээрийн хариуг «Асуулт, хариулт» хуудсанд нэмээрэй." });

  const good = d.sources.filter((s) => s.visits >= ENOUGH && s.source !== "direct").sort((a, b) => b.started / b.visits - a.started / a.visits)[0];
  if (good && good.started > 0) out.push({ text: `Маягт эхлүүлэх нь хамгийн их эх сурвалж: ${SOURCE_LABEL[good.source]}. ${good.visits} зочлолтод ${good.started} эхлэл.`, todo: "Зар, постоо эхлээд энд тавибал үр дүнтэй байж магадгүй." });

  const want = d.picks[0];
  if (want && d.picks.reduce((a, p) => a + p.count, 0) >= ENOUGH) out.push({ text: `Хамгийн их сонгосон нь «${want.label}» (${SERVICE_LABEL[want.svc]}): ${want.count} удаа.` });

  return out.filter((x): x is Advice => x !== null);
}
