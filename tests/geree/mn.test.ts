import { describe, expect, it } from "vitest";
import { articleLabel } from "@/lib/geree/mn";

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
});
