import { describe, expect, it } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import { diagnoseDraft } from "@/lib/gomdol/v2/diagnose";
import type { RawDraftV2 } from "@/lib/gomdol/v2/prompts";

const ART: LawArticleData = {
  id: "IH-343",
  lawCode: "IH",
  number: "343",
  title: "Ажил гүйцэтгэх гэрээ",
  paragraphs: [{ num: "343.1", text: "Ажил гүйцэтгэх гэрээгээр гүйцэтгэгч нь захиалагчийн даалгаврыг биелүүлэх үүрэг хүлээнэ.", notes: [] }],
  text: "",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
};

const QUOTE = "гүйцэтгэгч нь захиалагчийн даалгаврыг биелүүлэх";

/** diagnoseDraft зөвхөн legal, escalation, contract-ийг уншина */
const draft = (d: Partial<RawDraftV2>): RawDraftV2 => ({ legal: [], escalation: [], ...d }) as unknown as RawDraftV2;

describe("diagnoseDraft — туршилтын гомдлын хуулийн ишлэл яагаад хасагдсан", () => {
  it("зөв ишлэлийг OK, өгөөгүй зүйлийг NO_ARTICLE, байхгүй хэсгийг NO_PARAGRAPH, таарахгүй ишлэлийг QUOTE гэнэ", () => {
    const lines = diagnoseDraft(
      draft({
        legal: [
          { claim: "Гүйцэтгэгч ажлаа хийх үүрэгтэй.", lawRef: { articleId: "IH-343", paragraph: "343.1", quote: QUOTE } },
          { claim: "Хоцорсон.", lawRef: { articleId: "IH-352", paragraph: "352.1", quote: QUOTE } },
          { claim: "Хоцорсон.", lawRef: { articleId: "IH-343", paragraph: "343.9", quote: QUOTE } },
          { claim: "Хоцорсон.", lawRef: { articleId: "IH-343", paragraph: "343.1", quote: "огт өөр үгс энд бичигдсэн байна" } },
        ],
      }),
      [ART],
    );
    expect(lines[0]).toMatch(/^legal IH-343 ¶343\.1 OK /);
    expect(lines[1]).toMatch(/^legal IH-352 ¶352\.1 NO_ARTICLE /);
    expect(lines[2]).toMatch(/^legal IH-343 ¶343\.9 NO_PARAGRAPH /);
    expect(lines[3]).toMatch(/^legal IH-343 ¶343\.1 QUOTE /);
  });

  it("тайлбартаа заалтын дугаар бичсэн legal-ийг CLAIM_NUMBER гэж тэмдэглэнэ", () => {
    const [line] = diagnoseDraft(draft({ legal: [{ claim: "Гэрээний 4.1-д заасан хугацаа хэтэрсэн.", lawRef: { articleId: "IH-343", paragraph: "343.1", quote: QUOTE } }] }), [ART]);
    expect(line).toContain("CLAIM_NUMBER");
  });

  it("гэрээний заалтын тоо, segment-үүдийг бичнэ; гэрээгүй бол none", () => {
    const withContract = diagnoseDraft(draft({ contract: { terms: [{ segmentId: "S3", quote: "q", meaning: "m" }], conflicts: [] } }), [ART]);
    expect(withContract.at(-1)).toBe("contract terms 1: S3");
    const empty = diagnoseDraft(draft({ contract: { terms: [], conflicts: [] } }), [ART]);
    expect(empty.at(-1)).toBe("contract terms 0");
    expect(diagnoseDraft(draft({}), [ART]).at(-1)).toBe("contract terms none");
  });
});
