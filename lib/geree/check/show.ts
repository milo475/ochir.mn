import type { CheckReport, Found, ReadField } from "@/lib/geree/check/types";
import type { VerifiedLawRef } from "@/lib/geree/types";

/** Тайланг хүнд харуулах нийтлэг хэсэг: хуудас, хэвлэх хувилбар, саналын бичиг гурвуулаа. Хөтөч дээр ч ажиллана */

export const thousands = (v: string): string => v.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Уншсан утга: «1 200 000 төгрөг», «0,5 хувь», «Хоног тутам» */
export function valueText(f: ReadField, v: string): string {
  if (v === "") return "Бичигдээгүй";
  if (f.options.length) return f.options.find((o) => o.v === v)?.label ?? v;
  if (f.kind === "percent") return `${v.replace(".", ",")} хувь`;
  if (f.kind === "money") return `${thousands(v)} төгрөг`;
  return `${v.replace(".", ",")}${f.unit ? ` ${f.unit}` : ""}`;
}

/** Хүнээс асуух заалтууд: сэдэв, утгыг нь хоёр уншилт өөрөөр уншсан */
export const doubtful = (r: Pick<CheckReport, "reading">): Found[] => r.reading.clauses.filter((c) => !c.off && (!c.sure || Object.values(c.values).some((v) => !v.sure)));

/** Нэг зүйлийн хэд хэдэн хэсгийг эшилсэн бол нэг дор нэгтгэнэ */
export function lawsOf(laws: Readonly<Record<string, VerifiedLawRef>>, refs: readonly string[]): VerifiedLawRef[] {
  const out = new Map<string, VerifiedLawRef>();
  for (const ref of refs) {
    const l = laws[ref];
    if (!l) continue;
    const had = out.get(l.articleId);
    if (!had) out.set(l.articleId, l);
    else {
      const more = l.paragraphs.filter((p) => !had.paragraphs.some((x) => x.num === p.num && x.text === p.text));
      out.set(l.articleId, { ...had, paragraphs: [...had.paragraphs, ...more].sort((a, b) => a.num.localeCompare(b.num, "en", { numeric: true })) });
    }
  }
  return [...out.values()];
}
