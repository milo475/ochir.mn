import { statPage, type StatPage } from "@/lib/stats/stats";
import { sourceOf, type StatSource } from "@/lib/stats/visitor";

export interface Arrival {
  page: StatPage;
  referrer: string;
  search: string;
  origin: string;
  /** performance: navigate | reload | back_forward | prerender */
  navigation: string;
  /** Энэ цонхонд үзсэн хуудасны тоо; 1 — шинэ цонх */
  historyLength: number;
}

/**
 * Хуудас бүтнээрээ ачаалахад: зочлолтын эхлэл үү, үргэлжлэл үү. `from` нь `page`-тэй ижил бол «хөдөлсөнгүй» — нээсэн
 * тоонд орно, шинэ зочлолт ч, гарсан ч болохгүй:
 *  - дахин ачаалсан, буцах товчоор ирсэн;
 *  - сайтын холбоосыг шинэ цонхонд нээсэн (маягтаас нөхцөл, нууцлал уншихад маягт нь хэвээр үлдэнэ);
 *  - нууц линктэй хуудас руу гаднаас ирсэн: банкны апп, Wire-аас буцсан, эсвэл хадгалсан линкээ нээсэн.
 */
export function arrival(a: Arrival): { from: StatPage } | { source: StatSource } {
  const same = { from: a.page };
  if (a.navigation === "reload" || a.navigation === "back_forward") return same;
  const internal = a.referrer === a.origin || a.referrer.startsWith(`${a.origin}/`);
  const newTab = a.historyLength <= 1;
  if (internal) return newTab ? same : { from: statPage(new URL(a.referrer).pathname) ?? a.page };
  if (a.page.endsWith("/*")) return same;
  // Маягтын хуудсууд өмнөх хуудсаа хэлдэггүй (no-referrer) тул шинэ цонхны нөхцөл, нууцлал хаягийнх нь үед танигдана
  if (newTab && !a.referrer && (a.page === "/terms" || a.page === "/privacy")) return same;
  return { source: sourceOf(a.referrer, a.search) };
}
