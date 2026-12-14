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
