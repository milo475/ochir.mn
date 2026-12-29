import type { LawArticleData } from "@/lib/geree/types";

/**
 * Хуулийн төгсгөлд зарим заалтыг нь хойшлуулдаг: «23.1.… энэ хуулийн 7.1.6, 8.1.4 дэх заалт, 13.4 дэх хэсгийг 2027 оны
 * 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө.» Тэр заалтуудад нь тэмдэглэл болгож өгнө: `inForce` өдөр нь болтол хасна.
 */
const DELAY_RE = /энэ\s+хуулийн\s+([^:;]*?)\s*(\d{4}\s+оны\s+\d{1,2}\s*(?:дугаар|дүгээр)?\s+сарын\s+\d{1,2}(?:\s*-\s*[а-яёөү]+)?\s+өдрөөс)\s+(?:эхлэн\s+)?(?:дагаж\s+)?мөрд/giu;
const NUM = String.raw`\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(?:\.\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)*`;

export function withDelays(articles: LawArticleData[]): LawArticleData[] {
  const whole = new Map<string, string>();
  const parts = new Map<string, string>();
  for (const a of articles)
    for (const p of a.paragraphs)
      for (const m of p.text.matchAll(DELAY_RE)) {
        const list = m[1]!;
        // «… хүчин төгөлдөр болохоос өмнө», «… заасан журмыг»: заалтыг өөрийг нь хойшлуулаагүй
        if (/заасан|заасны|хүртэл|өмнө|хойш/iu.test(list)) continue;
        const note = `/Энэ заалтыг ${m[2]} эхлэн дагаж мөрдөнө./`;
        const articlesPart = new RegExp(String.raw`((?:${NUM}(?:\s*(?:,|болон|ба)\s*)?)+)\s*-?\s*(?:дугаар|дүгээр)\s+зүйл`, "giu");
        const rest = list.replace(articlesPart, (_, nums: string) => {
          for (const n of nums.match(new RegExp(NUM, "gu")) ?? []) whole.set(n, note);
          return " ";
        });
        for (const n of rest.match(new RegExp(NUM, "gu")) ?? []) parts.set(n, note);
      }
  if (!whole.size && !parts.size) return articles;
  return articles.map((a) => {
    const all = whole.get(a.number);
    if (!all && !a.paragraphs.some((p) => parts.has(p.num))) return a;
    return {
      ...a,
      paragraphs: a.paragraphs.map((p, i) => {
        const note = parts.get(p.num) ?? (all && i === 0 ? all.replace("/Энэ заалтыг", "/Энэ зүйлийг") : null);
        return note ? { ...p, notes: [...p.notes, note] } : p;
      }),
    };
  });
}
