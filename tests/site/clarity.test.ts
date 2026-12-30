import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import GereeServicePage from "@/app/services/geree/page";
import GomdolServicePage from "@/app/services/gomdol/page";
import { FormIntro } from "@/components/FormIntro";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { tg } from "@/data/prices";
import { missingBeforePay } from "@/lib/geree/ready";
import { gereeConfig } from "@/lib/geree/config";
import { gomdolConfig } from "@/lib/gomdol/config";
import { DOOR_TYPES } from "@/lib/gomdol/types";
import { typeChoices } from "@/lib/gomdol/v2/steps";
import { mainNav } from "@/lib/nav";
import { titleLines } from "@/lib/og";

/** Анх орсон хүн юу болохыг нь шууд ойлгох эсэх (2026-12-23) */
const html = (el: ReactElement) => renderToStaticMarkup(el);
const text = (s: string) =>
  s
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ")
    .replace(/\s+/g, " ");
const h1 = (s: string) => text(/<h1[\s\S]*?<\/h1>/.exec(s)?.[0] ?? "");
const plain = (n: number) => tg(n).replace(/\u00a0/g, " ");

const home = html(await HomePage());
const geree = html(createElement(GereeServicePage));
const gomdol = html(createElement(GomdolServicePage));

describe("нүүр: юу хийдэг сайт вэ", () => {
  it("гарчиг хоёр үйлчилгээг хоёуланг нь нэрлэнэ", () => {
    expect(h1(home)).toMatch(/гэрээ/i);
    expect(h1(home)).toMatch(/гомдо?л/i);
  });

  it("бүлгийн нэр цэсний нэртэй ижил", () => {
    const groups = [...home.matchAll(/data-service="([^"]+)"/g)].map((m) => m[1]);
    const menu = mainNav(false).filter((n) => n.href.startsWith("/services/")).map((n) => n.label);
    expect(groups).toEqual(menu);
  });

  it("гурван байдал тус бүр өөрийн маягт руу нэг товчтой, үнэтэй", () => {
    const chooser = home.slice(home.indexOf('id="songolt"'));
    for (const href of ["/geree", "/margaan", "/gomdol"]) {
      expect(chooser.match(new RegExp(`<a[^>]*href="${href}"`, "g")) ?? []).toHaveLength(1);
    }
    const t = text(home);
    for (const n of [gereeConfig().pricing.baseMnt, gereeConfig().pricing.largeMnt, gomdolConfig().signedPriceMnt, gomdolConfig().priceMnt]) expect(t).toContain(plain(n));
  });

  it("асуулт, хариултад дурдсан нэрс нүүрэнд хэвээр", () => {
    const t = text(home);
    for (const n of ["Танд юу тохиолдов?", "Гэрээ хийх гэж байна", "Гэрээ хийсэн", "Гэрээ хийгээгүй", "Аль нь болохоо мэдэхгүй байна"]) expect(t).toContain(n);
  });

  it("авах бичиг бүрийг тайлбарлаж, жишээг нь харуулна", () => {
    for (const d of ["Тайлан", "Шаардлага", "Нэхэмжлэл"]) expect(home).toContain(`data-doc="${d}"`);
    expect(text(home)).toMatch(/зохиомол/);
    expect(home).toContain('href="/services/geree#sample"');
    expect(home).toContain('href="/services/gomdol#sample"');
  });

  it("жижигрүүлсэн жишээ нь дэлгэц уншигч, Tab товчинд саад болохгүй", () => {
    const thumbs = [...home.matchAll(/<div[^>]*data-thumb[^>]*>/g)].map((m) => m[0]);
    expect(thumbs).toHaveLength(3);
    for (const x of thumbs) {
      expect(x).toContain('aria-hidden="true"');
      expect(x).toMatch(/\sinert(=""|\s|>)/);
    }
  });

  it("хуулийн зөвлөгөө биш гэдгийг хэлнэ, батлагдаагүй амлалтгүй", () => {
    expect(text(home)).toMatch(/зөвлөгөө биш|зөвлөгөөг орлохгүй/);
    for (const p of [home, geree, gomdol]) expect(text(p)).not.toMatch(/100 ?%|заавал ялна|хуульч бичсэн|баталгаатай ялна/i);
  });
});

describe("агуулга гүйлгэхийг хүлээж нуугдахгүй", () => {
  it.each([["/", home], ["/services/geree", geree], ["/services/gomdol", gomdol]])("%s: opacity:0-тэй хэсэггүй", (_p, s) => {
    expect(s).not.toMatch(/opacity:\s*0[;"]/);
  });
});

describe("танилцуулга хуудсууд", () => {
  it("гарчиг үйлчилгээгээ нэрлэнэ", () => {
    expect(h1(geree)).toMatch(/гэрээ/i);
    expect(h1(gomdol)).toMatch(/гомд/i);
  });

  it("Гомдол бичих: гэрээтэй, гэрээгүй хоёр эхлэл эхний хэсэгт", () => {
    const hero = gomdol.slice(0, gomdol.indexOf('id="steps-h"'));
    expect(hero).toContain('href="/gomdol"');
    expect(hero).toContain('href="/margaan"');
  });
});

describe("маягтын дээд хэсэг", () => {
  it("үнэ, хугацаа, авах зүйл, буруу орсон хүнд зөв хаалга", () => {
    const s = html(
      createElement(FormIntro, { title: "Гарчиг", lead: "Тайлбар", price: "15 000₮", time: "10 минут", get: "Тайлан", wrong: { q: "Гэрээтэй юу?", href: "/margaan", label: "Энд дарна" }, more: "/services/gomdol" }),
    );
    for (const x of ["Үнэ", "15 000₮", "Хугацаа", "10 минут", "Та авна", "Тайлан", "Гэрээтэй юу?"]) expect(text(s)).toContain(x);
    expect(s).toContain('href="/margaan"');
    expect(s).toContain('href="/services/gomdol"');
  });
});

describe("төлөх товч яагаад идэвхгүй байгааг хэлнэ", () => {
  const all = { type: true, pages: 2, infoOk: true, termsOk: true };
  it("бүгд бүрэн бол дутуу зүйлгүй", () => expect(missingBeforePay(all)).toEqual([]));
  it("дутууг маягтын дарааллаар", () => {
    expect(missingBeforePay({ type: false, pages: 0, infoOk: false, termsOk: false })).toEqual(["гэрээний төрлөө сонгох", "хуудсаа оруулах", "зөвшөөрлөө өгөх"]);
    expect(missingBeforePay({ ...all, pages: 0 })).toEqual(["хуудсаа оруулах"]);
    expect(missingBeforePay({ ...all, termsOk: false })).toEqual(["зөвшөөрлөө өгөх"]);
  });
});

describe("асуудлын төрлийн жагсаалт", () => {
  it.each(["none", "signed"] as const)("%s: «Бусад» хамгийн сүүлд, төрөл дутахгүй", (door) => {
    const c = typeChoices(door);
    expect(c.at(-1)).toBe("other");
    expect([...c].sort()).toEqual([...DOOR_TYPES[door]].sort());
  });
});

describe("брэндийн нэр (2026-12-28: OCHIR SERVICE → ЭРХ; 2026-12-30: → VEXO)", () => {
  it.each([["толгой", createElement(Header, { drafting: false, chat: true })], ["админы лого", createElement(Logo)]] as const)("%s: VEXO", (_n, el) => {
    expect(text(html(el))).toContain("VEXO");
  });

  it("толгойн холбоосыг дэлгэц уншигч нэрээр нь уншина", () => {
    expect(html(createElement(Header, { drafting: false, chat: true }))).toContain('aria-label="Vexo, нүүр хуудас"');
  });

  it("нэвтрэх товч хуудас бүрийн толгойд; нэвтрэлт хаалттай бол байхгүй", () => {
    const header = (login?: "in" | "out") => html(createElement(Header, { drafting: false, chat: true, login }));
    expect(header("out")).toMatch(/href="\/minii-bichig#nevtreh"[^>]*>.*?Нэвтрэх/);
    // Утсан дээр толгойд харагдахгүй: заавал бүртгүүлэх юм шиг ойлгогддог байсан. Цэсийн доод талд байна
    expect(header("out")).toMatch(/<a[^>]*hidden lg:inline-flex[^>]*href="\/minii-bichig#nevtreh"/);
    expect(header("in")).toContain("Миний бүртгэл");
    expect(header("in")).not.toContain("Нэвтрэх");
    expect(header()).not.toMatch(/Нэвтрэх|бүртгэл/);
  });
});

describe("хуваалцах зургийн гарчиг", () => {
  it("өгүүлбэр мөр дундаа тасрахгүй: мөр бүр тусдаа", () => {
    expect(titleLines("Гэрээг тань шалгаж,\nгомдол бичиж өгье")).toEqual(["Гэрээг тань шалгаж,", "гомдол бичиж өгье"]);
    expect(titleLines("Асуулт, хариулт")).toEqual(["Асуулт, хариулт"]);
  });
});
