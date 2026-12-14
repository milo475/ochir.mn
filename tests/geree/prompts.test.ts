import { describe, expect, it } from "vitest";
import { ANALYZE_SYSTEM } from "@/lib/geree/prompts";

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
