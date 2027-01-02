import { describe, expect, it } from "vitest";
import { articleLabel, chapterWord, lawHeading } from "@/lib/geree/mn";

describe("lawHeading — тайлан дахь хуулийн гарчиг", () => {
  it("хуулийн зүйл: «Хууль, N дугаар зүйл. Гарчиг»", () => {
    expect(lawHeading({ articleId: "IH-232", lawTitle: "Иргэний хууль", articleNumber: "232", articleTitle: "Анз" })).toBe(
      "Иргэний хууль, 232 дугаар зүйл. Анз",
    );
  });

  it("зүйлгүй тогтоол (ЗГ406): «1 дүгээр зүйл» гэж зохиохгүй, зөвхөн баримтын нэр", () => {
    const title = "Засгийн газрын 2026 оны 406 дугаар тогтоол (орон сууцны залилах гэмт хэргээс урьдчилан сэргийлэх)";
    expect(lawHeading({ articleId: "ZG406-1", lawTitle: title, articleNumber: "1", articleTitle: "ОРОН СУУЦЫН ЗАЛИЛАХ ГЭМТ ХЭРГЭЭС" })).toBe(title);
  });
});

describe("articleLabel — дугаар/дүгээр", () => {
  it("legalinfo.mn-ийн хэлбэртэй таарна", () => {
    expect(articleLabel("1")).toBe("1 дүгээр зүйл");
    expect(articleLabel("230")).toBe("230 дугаар зүйл");
    expect(articleLabel("231")).toBe("231 дүгээр зүйл");
    expect(articleLabel("232")).toBe("232 дугаар зүйл");
    expect(articleLabel("244")).toBe("244 дүгээр зүйл");
    expect(articleLabel("249")).toBe("249 дүгээр зүйл");
    expect(articleLabel("240")).toBe("240 дүгээр зүйл");
    expect(articleLabel("290")).toBe("290 дүгээр зүйл");
    expect(articleLabel("210")).toBe("210 дугаар зүйл");
    expect(articleLabel("300")).toBe("300 дугаар зүйл");
    expect(articleLabel("5/1")).toBe("5/1 дүгээр зүйл");
  });

  // legalinfo.mn: «42¹ дүгээр зүйл», «12¹ дүгээр зүйл» — нөхцөл нь дээд индексийн тооноос
  it("дээд индекстэй зүйл", () => {
    expect(articleLabel("42¹")).toBe("42¹ дүгээр зүйл");
    expect(articleLabel("12¹")).toBe("12¹ дүгээр зүйл");
    expect(articleLabel("6²")).toBe("6² дугаар зүйл");
  });
});

describe("chapterWord — баримт бичгийн бүлгийн дугаар («НЭГ. ЕРӨНХИЙ ЗҮЙЛ»)", () => {
  it("1–10-ыг монгол үгээр, том үсгээр", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(chapterWord)).toEqual(["НЭГ", "ХОЁР", "ГУРАВ", "ДӨРӨВ", "ТАВ", "ЗУРГАА", "ДОЛОО", "НАЙМ", "ЕС", "АРАВ"]);
  });
  it("хүрээнээс гадуур бол тоогоор", () => {
    expect(chapterWord(11)).toBe("АРВАН НЭГ");
    expect(chapterWord(15)).toBe("АРВАН ТАВ");
    expect(chapterWord(16)).toBe("16");
    expect(chapterWord(0)).toBe("0");
  });
});
