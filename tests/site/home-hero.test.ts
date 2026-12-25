import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { CONTRACT_PERCENT, LEGAL_PERCENT, percentText } from "@/components/geree/landing/late-fee";
import { SAMPLE_REPORT } from "@/components/geree/landing/sample";
import { phone, phoneHref } from "@/lib/site";

/** Эхний дэлгэц (2026-12-25): үйлчилгээ бүрийн товч, гурван баталгаа, утас, жишээ гэрээний дүгнэлт */
const render = () => renderToStaticMarkup(createElement(HomePage));
const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ");
const heroOf = (s: string) => s.slice(0, s.indexOf('id="songolt"'));
const link = (s: string, href: string) => text(new RegExp(`<a[^>]*href="${href}"[^>]*>[\\s\\S]*?</a>`).exec(s)?.[0] ?? "");
const hero = heroOf(render());

afterEach(() => vi.unstubAllEnvs());

describe("нүүр: эхний дэлгэцийн хоёр товч", () => {
  it("нэр, хэзээ, үнэ нь тохиргооноос — хамгийн бага үнэ", () => {
    vi.stubEnv("GEREE_PRICE_MNT", "17000");
    vi.stubEnv("GOMDOL_PRICE_MNT", "31000");
    vi.stubEnv("MARGAAN_PRICE_MNT", "28000");
    const h = heroOf(render());
    expect(link(h, "/geree")).toBe("Гэрээ шалгуулах Гарын үсэг зурахаас өмнө · 17 000₮-өөс");
    expect(link(h, "#gomdol-bichih")).toBe("Гомдол бичүүлэх Асуудал гарсны дараа · 28 000₮-өөс");
  });

  it("«Гомдол бичүүлэх» нь гэрээтэй, гэрээгүй хоёр сонголттой хэсэг рүү очно", () => {
    const s = render();
    const target = s.slice(s.indexOf('id="gomdol-bichih"'));
    expect(s.match(/id="gomdol-bichih"/g)).toHaveLength(1);
    expect(target).toMatch(/^id="gomdol-bichih" data-service="Гомдол бичих"/);
    expect(target).toContain('href="/margaan"');
    expect(target).toContain('href="/gomdol"');
  });
});

describe("нүүр: баталгаа, утас", () => {
  it("гурван мөр, AI-ийн тухай өгүүлбэр, залгадаг дугаар", () => {
    for (const x of [
      "Хуулийн ишлэл бүрийг legalinfo.mn-тэй тулгадаг",
      "Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг буцаана",
      "Бичиг тань 30 хоногийн дараа устна",
      "AI-ийн бэлдсэн загвар, хуулийн зөвлөгөө биш",
    ])
      expect(text(hero)).toContain(x);
    expect(link(hero, phoneHref.replace("+", "\\+"))).toBe(phone);
  });
});

describe("нүүр: жишээ гэрээний дүгнэлт", () => {
  it("шошго, дүгнэлт харагдана, тайрдаг хэсгийн гадна", () => {
    const cap = /<figcaption>([\s\S]*?)<\/figcaption>/.exec(hero)?.[1] ?? "";
    expect(text(cap)).toContain("Жишээ гэрээ");
    expect(text(cap)).toContain("30 хоног хоцорвол 360 000₮. Хуулиар хамгийн ихдээ 180 000₮");
    expect(hero.indexOf("</figcaption>")).toBeLessThan(hero.indexOf("overflow-hidden", hero.indexOf("<figure")));
  });

  it("хувь нь зурган дахь заалт, жишээ тайлан, хуулийн үгтэй таарна", () => {
    const f = SAMPLE_REPORT.findings[0]!;
    expect(text(hero)).toContain(`төлбөрийн ${percentText(CONTRACT_PERCENT)} хувиар алданги`);
    expect(text(hero)).toContain("сард 1 200 000 төгрөг");
    expect(f.quotes[0]!.text).toContain(`${percentText(CONTRACT_PERCENT)} хувиар`);
    expect(f.law[0]!.paragraphs.find((p) => p.num === "232.6")!.text).toContain(`${percentText(LEGAL_PERCENT)} хувиас хэтрэхгүй`);
  });
});
