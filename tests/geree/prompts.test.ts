import { describe, expect, it } from "vitest";
import { ANALYZE_SYSTEM, analyzeTask, REPORT_SCHEMA, reportZ } from "@/lib/geree/prompts";

describe("apartmentBasis — орон сууц захиалгын гэрээг нэг бүлгээр", () => {
  const seg = [{ id: "S1", page: 1, text: "Гүйцэтгэгч баригдаж буй орон сууцыг хүлээлгэн өгнө." }];

  it("JSON schema-д заавал, утга нь «», work, sale", () => {
    const s = REPORT_SCHEMA as { properties: Record<string, { enum?: string[] }>; required: string[] };
    expect(s.properties.apartmentBasis!.enum).toEqual(["", "work", "sale"]);
    expect(s.required).toContain("apartmentBasis");
  });

  it("zod: work/sale хадгална, «» → undefined", () => {
    const base = { isContract: true, findings: [], missing: [], questions: [], notChecked: [] };
    expect(reportZ.parse({ ...base, apartmentBasis: "sale" }).apartmentBasis).toBe("sale");
    expect(reportZ.parse({ ...base, apartmentBasis: "" }).apartmentBasis).toBeUndefined();
  });

  it("орон сууц захиалгын даалгаварт бүлэг сонгох дүрэм бий, бусад төрөлд байхгүй", () => {
    const t = analyzeTask("apartment", [], seg);
    expect(t).toMatch(/apartmentBasis/);
    expect(t).toMatch(/IH-343/);
    expect(t).toMatch(/IH-243/);
    expect(analyzeTask("rental", [], seg)).not.toMatch(/apartmentBasis/);
  });
});

// Production туршилт (2026-12-14): цэвэр гэрээнд хоёр талд адил 30 хоногийн мэдэгдлийг «өндөр» гэж,
// хуулийн хязгаар зөрчсөн алданги 1%, туршилт 6 сарыг «дунд» гэж үнэлсэн → зэргийн дүрмийг нарийсгасан
describe("ANALYZE_SYSTEM — эрсдэлийн зэрэг", () => {
  const rule = ANALYZE_SYSTEM.split("\n").filter((l) => /"(high|medium|low)"/.test(l)).join("\n");

  it("хуулийн хязгаар зөрчсөн (мөнгө, ажил, орон байранд нөлөөлөх) заалт — high", () => {
    expect(rule).toMatch(/"high"[\s\S]*beyond a limit[\s\S]*provided article/);
  });

  it("хоёр талд адил, хуулиар тохиролцож болох заалт — дээд тал нь medium", () => {
    expect(rule).toMatch(/applies equally to both parties[\s\S]*at most "medium"/);
  });
});

// Хэрэглэгчийн эрхийг хамгаалах тухай хууль 3.1.1–3.1.4: хэрэглэгч — хувийн хэрэгцээндээ авч буй хувь хүн;
// худалдагч, гүйцэтгэгч — бараа, ажил, үйлчилгээ борлуулж буй этгээд. Хоёр хувь хүний гэрээнд ишлэхгүй.
describe("Хэрэглэгчийн эрхийн хууль — зөвхөн бизнестэй гэрээнд", () => {
  it("ANALYZE_SYSTEM-д хэрэглэх нөхцөл бий", () => {
    expect(ANALYZE_SYSTEM).toMatch(/HEHT-[\s\S]*business[\s\S]*personal, family or household[\s\S]*two private persons/);
  });
});

describe("сургалт, агентлаг — Иргэний хуулийн бүлэг сонгох заавар", () => {
  const seg = [{ id: "S1", page: 1, text: "Агентлаг сургуульд бүртгүүлэх үйлчилгээ үзүүлнэ." }];

  it("зөвхөн «Сургалт, агентлаг» төрөлд", () => {
    const t = analyzeTask("service", [], seg);
    for (const id of ["IH-359", "IH-370", "IH-399", "IH-410"]) expect(t).toContain(id);
    expect(analyzeTask("work", [], seg)).not.toContain("IH-370");
  });
});
