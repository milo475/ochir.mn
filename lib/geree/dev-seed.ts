import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseLawHtml } from "@/lib/geree/laws/parse";
import { requiredArticleIds } from "@/lib/geree/laws/selection";
import { requiredDraftIds } from "@/lib/bichuuleh/registry";
import { gomdolRequiredIds, PROCEDURE_ARTICLES } from "@/lib/gomdol/selection";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import type { GereeStore } from "@/lib/geree/store";
import type { LawArticleData, LawCode } from "@/lib/geree/types";

/**
 * ЗӨВХӨН локал туршилт (GEREE_DEV_FAKES=1 + GEREE_STORE=memory): хуулийн санг
 * тестийн fixture (legalinfo.mn-ийн жинхэнэ ИХ 1, 230–233 зүйл)-ээр, бусад шаардлагатай
 * зүйлийг «туршилтын текст»-ээр дүүргэнэ. Production хэзээ ч энэ замаар явахгүй.
 */
export function seedDevLibrary(store: GereeStore): void {
  const real = new Map<string, LawArticleData>();
  try {
    const html = readFileSync(join(process.cwd(), "tests/fixtures/legalinfo-ih-excerpt.html"), "utf8");
    for (const a of parseLawHtml(html, "IH", LAW_SOURCES[0]!.url).articles) real.set(a.id, a);
  } catch {
    /* fixture байхгүй — бүгд туршилтын текст */
  }
  const byLaw = new Map<LawCode, LawArticleData[]>();
  // Гомдол бичих, гэрээ бичүүлэх ч ижил санг хэрэглэнэ
  for (const id of new Set([...requiredArticleIds(), ...gomdolRequiredIds(), ...PROCEDURE_ARTICLES, ...requiredDraftIds()])) {
    const [code, number] = id.split("-") as [LawCode, string];
    const src = LAW_SOURCES.find((s) => s.code === code)!;
    const a: LawArticleData = real.get(id) ?? {
      id,
      lawCode: code,
      number,
      title: "Туршилтын зүйл",
      paragraphs: [{ num: `${number}.1`, text: "Локал туршилтын текст — production-д legalinfo.mn-ээс татна.", notes: [] }],
      text: `${number}.1.Локал туршилтын текст.`,
      sourceUrl: src.url,
    };
    byLaw.set(code, [...(byLaw.get(code) ?? []), a]);
  }
  const now = new Date();
  for (const [code, list] of byLaw) {
    const src = LAW_SOURCES.find((s) => s.code === code)!;
    void store.replaceLaw(code, { title: src.title, url: src.url, syncedAt: now }, list);
  }
}
