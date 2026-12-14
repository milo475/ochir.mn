import { describe, expect, it } from "vitest";
import { gereeConfig } from "@/lib/geree/config";

describe("gereeConfig", () => {
  it("анхдагч утгууд", () => {
    const c = gereeConfig({});
    expect(c.pricing).toEqual({ baseMnt: 15000, largeMnt: 20000, largeFromPages: 11 });
    expect(c.model).toBe("claude-opus-5-5");
    expect(c.store).toBe("prisma");
    expect(c.ai).toBe("anthropic");
    expect(c.wire).toBe("real");
    expect(c.anthropicKey).toBeNull();
    expect(c.wireKey).toBeNull();
    expect(c.wireBaseUrl).toBeNull();
    expect(c.allowedOperators).toBeNull();
  });

  it("GEREE_PRICE_MNT — зөвхөн эерэг бүхэл тоо", () => {
    expect(gereeConfig({ GEREE_PRICE_MNT: "100" }).pricing.baseMnt).toBe(100);
    expect(gereeConfig({ GEREE_PRICE_MNT: "abc" }).pricing.baseMnt).toBe(15000);
    expect(gereeConfig({ GEREE_PRICE_MNT: "0" }).pricing.baseMnt).toBe(15000);
    expect(gereeConfig({ GEREE_PRICE_MNT: "-5" }).pricing.baseMnt).toBe(15000);
    expect(gereeConfig({ GEREE_PRICE_MNT: "12.5" }).pricing.baseMnt).toBe(15000);
  });

  it("GEREE_PRICE_LARGE_MNT — 11–20 хуудастай гэрээний үнэ", () => {
    expect(gereeConfig({ GEREE_PRICE_LARGE_MNT: "25000" }).pricing.largeMnt).toBe(25000);
    expect(gereeConfig({ GEREE_PRICE_LARGE_MNT: "x" }).pricing.largeMnt).toBe(20000);
  });

  it("хуурамч adapter-ууд зөвхөн GEREE_DEV_FAKES=1 үед", () => {
    const off = gereeConfig({ GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake" });
    expect([off.store, off.ai, off.wire]).toEqual(["prisma", "anthropic", "real"]);
    const on = gereeConfig({ GEREE_DEV_FAKES: "1", GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake" });
    expect([on.store, on.ai, on.wire]).toEqual(["memory", "fake", "fake"]);
  });

  it("түлхүүр, Wire тохиргоо — хоосон зайг тайрна", () => {
    const c = gereeConfig({
      ANTHROPIC_API_KEY: " k1 ",
      WIRE_API_KEY: "k2",
      WIRE_BASE_URL: "http://localhost:4010/",
      WIRE_ALLOWED_OPERATORS: " qpay, khanbank ,",
      GEREE_MODEL: "claude-sonnet-5-5",
    });
    expect(c.anthropicKey).toBe("k1");
    expect(c.wireKey).toBe("k2");
    expect(c.wireBaseUrl).toBe("http://localhost:4010");
    expect(c.allowedOperators).toEqual(["qpay", "khanbank"]);
    expect(c.model).toBe("claude-sonnet-5-5");
  });
});
