import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import MyDocsPage, { metadata } from "@/app/minii-bichig/page";
import { allSaved } from "@/components/minii/saved";
import { mainNav } from "@/lib/nav";

const store = (v: Record<string, unknown>) =>
  vi.stubGlobal("localStorage", { getItem: (k: string) => (k in v ? JSON.stringify(v[k]) : null), setItem: () => undefined });

describe("Миний бичгүүд", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("гэрээ, гомдол хоёрыг нэг жагсаалтад, шинээс нь эхэлж, өөр өөрийн хуудас руу", () => {
    store({
      "ochir-geree": [{ id: "a", token: "ta", type: "rental", createdAt: "2026-12-20T00:00:00Z" }],
      "ochir-gomdol": [
        { id: "c", token: "tc", type: "Дэлгүүр, бараа", createdAt: "2026-12-22T00:00:00Z" },
        { id: "b", token: "tb", type: "Зээл", createdAt: "2026-12-10T00:00:00Z" },
      ],
    });
    expect(allSaved().map((d) => [d.href, d.service, d.type])).toEqual([
      ["/gomdol/tc", "Гомдол бичих", "Дэлгүүр, бараа"],
      ["/geree/ta", "Гэрээ шалгах", "Байр түрээс"],
      ["/gomdol/tb", "Гомдол бичих", "Зээл"],
    ]);
  });

  it("юу ч хадгалаагүй, эсвэл хадгалалт хаалттай бол хоосон", () => {
    store({});
    expect(allSaved()).toEqual([]);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
    });
    expect(allSaved()).toEqual([]);
  });

  it("цэснээс олдоно; хувийн хуудас тул хайлтад орохгүй", () => {
    expect(mainNav(false).map((n) => n.href)).toContain("/minii-bichig");
    expect(metadata.robots).toMatchObject({ index: false });
    expect(metadata.referrer).toBe("no-referrer");
    expect(renderToStaticMarkup(createElement(MyDocsPage))).toMatch(/<h1[^>]*>Миний бичгүүд<\/h1>/);
  });
});
