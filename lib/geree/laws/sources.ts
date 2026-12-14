import type { LawCode } from "@/lib/geree/types";

/**
 * Хуулийн сангийн эх сурвалж — зөвхөн legalinfo.mn (албан ёсны «Эрх зүйн
 * мэдээллийн нэгдсэн систем»). `minArticles` — 2026-12-14-нд Chrome-оор
 * тоолсон зүйлийн тооны ~90% (үүнээс цөөн задарвал хуудас өөрчлөгдсөн/дутуу
 * гэж үзээд хуучин сангаа үлдээнэ).
 *
 * Хэрэглэгчийн эрхийг хамгаалах тухай хууль (2003, lawId 551) — хүчин
 * төгөлдөр эсэхийг баталгаажуулж чадаагүй (шинэчилсэн найруулгын төсөл
 * хэлэлцэгдэж байсан) тул эхний хувилбарт ОРУУЛААГҮЙ.
 */
export interface LawSource {
  code: LawCode;
  title: string;
  lawId: string;
  url: string;
  minArticles: number;
  /** Зүйлгүй баримт (тогтоол): заалтууд нь «1.1», «2.1»… — тайланд «N дүгээр зүйл» гэж бичихгүй */
  flat?: boolean;
}

const url = (lawId: string) => `https://legalinfo.mn/mn/detail?lawId=${lawId}`;

export const LAW_SOURCES: LawSource[] = [
  { code: "IH", title: "Иргэний хууль", lawId: "299", url: url("299"), minArticles: 497 },
  { code: "HT", title: "Хөдөлмөрийн тухай хууль", lawId: "16230709635751", url: url("16230709635751"), minArticles: 149 },
  {
    code: "ZG406",
    title: "Засгийн газрын 2026 оны 406 дугаар тогтоол (орон сууцны залилах гэмт хэргээс урьдчилан сэргийлэх)",
    lawId: "17909594590852",
    url: url("17909594590852"),
    minArticles: 1,
    flat: true,
  },
];

export function lawSource(code: LawCode): LawSource | undefined {
  return LAW_SOURCES.find((s) => s.code === code);
}

export function lawTitle(code: LawCode): string {
  return lawSource(code)?.title ?? code;
}
