import type { LawArticleData, LawCode } from "@/lib/geree/types";

/**
 * Хуулийн сангийн эх сурвалж — зөвхөн legalinfo.mn (албан ёсны «Эрх зүйн
 * мэдээллийн нэгдсэн систем»). `minArticles` — 2026-12-14-нд Chrome-оор
 * тоолсон зүйлийн тооны ~90% (үүнээс цөөн задарвал хуудас өөрчлөгдсөн/дутуу
 * гэж үзээд хуучин сангаа үлдээнэ).
 *
 * 2026-12-14-нд legalinfo.mn дээр бүгд «Эрх зүйн акт» (хүчинтэй) табтай. Хууль хүчингүй
 * болбол таб нь «Хүчингүй эрх зүйн акт» болдог — тэр үед sync сангаа шинэчлэхгүй.
 *   - Хэрэглэгчийн эрхийг хамгаалах тухай (2003, сүүлд 2024-01-12-нд өөрчилсөн, 21 зүйл) —
 *     шинэчилсэн найруулга нь зөвхөн төсөл.
 *   - Даатгалын тухай (2004 оны шинэчилсэн найруулга, lawId 232; 7090 нь хүчингүй болсон хуучин хууль),
 *     85 зүйл + 6¹, 12¹, 82¹. 3.2: гэрээний харилцааг Иргэний хуулиар зохицуулна.
 *   - Харилцаа холбооны тухай (2001, 33 зүйл + 6¹, 19¹, 30¹).
 *   - Иргэний хэрэг шүүхэд хянан шийдвэрлэх тухай (2002, lawId 302, 2026-12-16-нд ~220 зүйл, «Эрх зүйн акт»):
 *     гомдлын v2-ийн нэхэмжлэлийн бүрдэл (62), харьяалал (14), хүлээн авахаас татгалзах (65), тусгайлсан журам (75¹).
 *     Шинэчилсэн найруулга нь 2026-д төсөл (санал авсан) — хүчин төгөлдөр болбол энэ хуудас хүчингүй болно.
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
  { code: "HEHT", title: "Хэрэглэгчийн эрхийг хамгаалах тухай хууль", lawId: "551", url: url("551"), minArticles: 19 },
  { code: "DT", title: "Даатгалын тухай хууль", lawId: "232", url: url("232"), minArticles: 79 },
  { code: "HHT", title: "Харилцаа холбооны тухай хууль", lawId: "523", url: url("523"), minArticles: 32 },
  { code: "IHSH", title: "Иргэний хэрэг шүүхэд хянан шийдвэрлэх тухай хууль", lawId: "302", url: url("302"), minArticles: 150 },
];

export function lawSource(code: LawCode): LawSource | undefined {
  return LAW_SOURCES.find((s) => s.code === code);
}

/** Зүйлийн хуулийн нэр: бүх хуулийн сангийнх (lib/laws) нэрээ өөртөө авч явна */
export const titleOfLaw = (a: Pick<LawArticleData, "lawCode" | "lawTitle">): string => a.lawTitle ?? lawTitle(a.lawCode as LawCode);

export function lawTitle(code: LawCode): string {
  return lawSource(code)?.title ?? code;
}
