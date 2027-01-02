import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import GereeServicePage from "@/app/services/geree/page";
import { CONTRACT_PERCENT, LEGAL_PERCENT, percentText } from "@/components/geree/landing/late-fee";
import { sampleReport } from "@/components/geree/landing/sample";
import { phone, phoneHref } from "@/lib/site";

/** Эхний дэлгэц (2026-12-30): хөшөөтэй хар хөх толгой, үйлчилгээний самбар (үнэтэй), гурван баталгаа, утас */
const render = async () => renderToStaticMarkup(await HomePage());
const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ");
const heroOf = (s: string) => s.slice(0, s.indexOf('id="songolt"'));
const link = (s: string, href: string) => text(new RegExp(`<a[^>]*href="${href}"[^>]*>[\\s\\S]*?</a>`).exec(s)?.[0] ?? "");
const panel = (s: string, name: string) => new RegExp(`<li[^>]*data-panel="${name}"[\\s\\S]*?</li>`).exec(s)?.[0] ?? "";
const hero = heroOf(await render());
const page = renderToStaticMarkup(await GereeServicePage());

afterEach(() => vi.unstubAllEnvs());

describe("нүүр: эхний дэлгэцийн самбар", () => {
  it("нэр, хэзээ, үнэ нь тохиргооноос — хамгийн бага үнэ", async () => {
    vi.stubEnv("GEREE_PRICE_MNT", "17000");
    vi.stubEnv("GOMDOL_PRICE_MNT", "31000");
    vi.stubEnv("MARGAAN_PRICE_MNT", "28000");
    const h = heroOf(await render());
    const check = panel(h, "Гэрээ шалгах");
    const complain = panel(h, "Гомдол бичих");
    for (const x of ["Гарын үсэг зурахаас өмнө", "17 000₮-өөс"]) expect(text(check)).toContain(x);
    for (const x of ["Асуудал гарсны дараа", "28 000₮-өөс"]) expect(text(complain)).toContain(x);
    expect(link(check, "/geree")).toBe("Гэрээ шалгах: Эхлэх");
    expect(link(complain, "#gomdol-bichih")).toBe("Гомдол бичих: Эхлэх");
  });

  it("«Гэрээ бичүүлэх» нээлттэй үед самбарт гурвуулаа, хаалттай үед хоёр", async () => {
    expect(hero.match(/data-panel=/g)).toHaveLength(2);
    vi.stubEnv("BICHUULEH_ENABLED", "1");
    const h = heroOf(await render());
    expect(h.match(/data-panel=/g)).toHaveLength(3);
    expect(link(panel(h, "Гэрээ бичүүлэх"), "/geree-bichuuleh")).toBe("Гэрээ бичүүлэх: Эхлэх");
  });

  it("хөшөөний зураг байгаа, дэлгэц уншигчид саад болохгүй", () => {
    const img = /<img[^>]*justice-1024[^>]*>/.exec(hero)?.[0] ?? "";
    expect(img).toContain('alt=""');
    for (const m of img.matchAll(/\/brand\/[a-z0-9-]+\.webp/g)) expect(existsSync(`public${m[0]}`), m[0]).toBe(true);
  });

  it("«Гомдол бичүүлэх» нь гэрээтэй, гэрээгүй хоёр сонголттой хэсэг рүү очно", async () => {
    const s = await render();
    const target = s.slice(s.indexOf('id="gomdol-bichih"'));
    expect(s.match(/id="gomdol-bichih"/g)).toHaveLength(1);
    expect(target).toMatch(/^id="gomdol-bichih" data-service="Гомдол бичих"/);
    expect(target).toContain('href="/margaan"');
    expect(target).toContain('href="/gomdol"');
  });
});

describe("нүүр: баталгаа, утас", () => {
  it("гурван мөр, загвар гэдгийг хэлсэн өгүүлбэр, залгадаг дугаар", () => {
    for (const x of [
      "Хуулийн ишлэл бүрийг legalinfo.mn-тэй тулгадаг",
      "Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг буцаана",
      "Бичиг тань 30 хоногийн дараа устна",
      "Програмын бүрдүүлсэн загвар, хуулийн зөвлөгөө биш",
    ])
      expect(text(hero)).toContain(x);
    expect(link(hero, phoneHref.replace("+", "\\+"))).toBe(phone);
  });
});

describe("«Гэрээ шалгах» танилцуулга: жишээ гэрээний дүгнэлт", () => {
  it("шошго, дүгнэлт харагдана", () => {
    const cap = /<figcaption>([\s\S]*?)<\/figcaption>/.exec(page)?.[1] ?? "";
    expect(text(cap)).toContain("Жишээ гэрээ");
    expect(text(cap)).toContain("30 хоног хоцорвол 360 000₮. Хуулиар хамгийн ихдээ 180 000₮");
  });

  it("хувь нь зурган дахь заалт, жишээ тайлан, хуулийн үгтэй таарна", async () => {
    const r = await sampleReport();
    const f = r.items.find((x) => x.id === "penalty.daily")!;
    expect(text(page)).toContain(`төлбөрийн ${percentText(CONTRACT_PERCENT)} хувиар алданги`);
    expect(text(page)).toContain("сард 1 200 000 төгрөг");
    expect(r.reading.clauses.find((c) => f.clauses.includes(c.id))!.quote).toContain(`${percentText(CONTRACT_PERCENT)} хувиар`);
    expect(f.law.flatMap((ref) => r.laws[ref]!.paragraphs).find((p) => p.num === "232.6")!.text).toContain(`${percentText(LEGAL_PERCENT)} хувиас хэтрэхгүй`);
  });
});
