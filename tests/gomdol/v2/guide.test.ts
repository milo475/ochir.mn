import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SAMPLE_V2_INPUT, SAMPLE_V2_RESULT } from "@/components/gomdol/landing/sample-v2";
import { NextSteps } from "@/components/gomdol/v2/NextSteps";
import { addDays, claimGuide, laborDeadline, letterGuide, PROPOSAL_GUIDE } from "@/lib/gomdol/v2/guide";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";

const all = (steps: ReturnType<typeof claimGuide>) => steps.flatMap((s) => [s.title, ...s.text, ...(s.items ?? []), s.law?.label ?? ""]).join("\n");
const labor: ComplaintResultV2 = { ...SAMPLE_V2_RESULT, kind: "labor" };
const fired: ComplaintInputV2 = { ...SAMPLE_V2_INPUT, type: "employment", answers: { status: "Халагдсан", decisionDate: "2026-12-10" } };

describe("«Одоо юу хийх вэ?»", () => {
  it("огноо: сар, жил, өндөр жил дамжина; буруу огноог тооцохгүй", () => {
    expect(addDays("2026-12-25", 10)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    for (const bad of ["", "Мэдэхгүй", "2026-02-30", "2026-13-01", "26-1-1"]) expect(addDays(bad, 10)).toBeNull();
  });

  it("халагдсан хүнд 30 хоногийн сүүлийн өдрийг, шаардлага, өргөдөл хоёуланд нь хэлнэ", () => {
    expect(laborDeadline(fired)).toBe("2027-01-09");
    expect(all(letterGuide(labor, fired))).toContain("Сүүлийн өдөр: 2027.01.09");
    expect(all(claimGuide(labor, fired))).toContain("Сүүлийн өдөр: 2027.01.09");
    expect(all(claimGuide(labor, fired))).toContain("158.2.2");
  });

  it("огноог мэдэхгүй, эсвэл халагдаагүй бол ерөнхий хугацаа (30, 90)", () => {
    for (const answers of [{ status: "Халагдсан", decisionDate: "Мэдэхгүй" }, { status: "Ажиллаж байгаа" }, {}] as Record<string, string>[]) {
      const t = all(claimGuide(labor, { ...fired, answers }));
      expect(t).toContain("30 хоногийн дотор");
      expect(t).toContain("90 хоногийн дотор");
      expect(t).not.toContain("null");
    }
  });

  it("шүүхийн зам: хураамж, хувилах, давж заалдах хугацаа; e-court-ыг туршилт гэж хэлнэ", () => {
    const t = all(claimGuide(SAMPLE_V2_RESULT, SAMPLE_V2_INPUT));
    expect(t).toContain("хариуцагч бүрт");
    expect(t).toContain("туршилтын горимтой");
    expect(t).toContain("14 хоногийн дотор давж заалдах");
    expect(t.match(/тэмдэгтийн хураамж төлсөн баримт/giu)).toHaveLength(1);
    expect(all(claimGuide({ ...SAMPLE_V2_RESULT, claim: { ...SAMPLE_V2_RESULT.claim, feeMnt: null } }, SAMPLE_V2_INPUT))).toContain("Дүн, төлөх дансыг шүүхээс");
  });

  it("өгсөн огнооны талбар зөвхөн хариу хүлээх алхамд, хэвлэгдэхгүй", () => {
    const steps = letterGuide(SAMPLE_V2_RESULT, SAMPLE_V2_INPUT);
    expect(steps[2]!.title).toBe(`Хариуг ${SAMPLE_V2_RESULT.letter.deadlineDays} хоног хүлээнэ`);
    const html = renderToStaticMarkup(createElement(NextSteps, { steps, reply: { token: "t", days: 10, at: 2 } }));
    expect(html.match(/type="date"/g)).toHaveLength(1);
    expect(html).toContain("no-print");
    expect(renderToStaticMarkup(createElement(NextSteps, { steps: PROPOSAL_GUIDE }))).not.toContain('type="date"');
  });
});
