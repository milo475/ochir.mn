import { tg } from "@/data/prices";
import { PLANS } from "@/lib/pass/plans";
import { describe, expect, it } from "vitest";
import { cornerShown, isActive, mainNav, serviceLinks } from "@/lib/nav";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";

const REMOVED = /^\/(pricing|order)(\/|$)|^\/services\/(delivery|fleet|subscription|web|system|automation|huvi-hund)(\/|$)/;

describe("цэс — зөвхөн хувь хүнд (12/19)", () => {
  it("үндсэн цэс: Нүүр · Гэрээ шалгах · Гомдол бичих · Хууль · Заавар · Миний бичгүүд · Асуулт", () => {
    expect(mainNav(false).map(({ href, label }) => ({ href, label }))).toEqual([
      { href: "/", label: "Нүүр" },
      { href: "/services/geree", label: "Гэрээ шалгах" },
      { href: "/services/gomdol", label: "Гомдол бичих" },
      { href: "/huuli", label: "Хууль" },
      { href: "/zaavar", label: "Заавар" },
      { href: "/minii-bichig", label: "Миний бичгүүд" },
      { href: "/faq", label: "Асуулт" },
    ]);
  });

  it("AI чат нээлттэй үед л цэсэнд", () => {
    expect(mainNav(true, true).map((n) => n.href)).toContain("/chat");
    expect(mainNav(true).map((n) => n.href)).not.toContain("/chat");
  });
  it("«Багц» зарж байгаа үед л, хамгийн бага үнэтэйгээ", () => {
    expect(mainNav(true, true).map((n) => n.label)).not.toContain("Багц");
    expect(mainNav(true, true, true).find((n) => n.label === "Багц")).toEqual({ href: "/#bagts", label: "Багц", hint: `Бичиг, AI чат хамтдаа: ${tg(PLANS.week.priceMnt)}-өөс` });
  });

  it("үйлчилгээ бүр хэзээ хэрэгтэйг нэг мөрөөр хэлнэ (утасны цэс)", () => {
    for (const n of mainNav(true).filter((x) => x.href.startsWith("/services/"))) expect(n.hint?.length ?? 0).toBeGreaterThan(5);
  });

  it("хөлийн үйлчилгээ: «Танд юу тохиолдов?» нь нүүр", () => {
    expect(serviceLinks(false).map((l) => l.href)).toEqual(["/", "/services/geree", "/services/gomdol"]);
    expect(serviceLinks(false)[0]!.label).toBe("Танд юу тохиолдов?");
  });

  it("хасагдсан хуудас руу холбоос алга", () => {
    for (const l of [...mainNav(true), ...serviceLinks(true)]) expect(l.href).not.toMatch(REMOVED);
  });

  it("булангийн багцын товч хүний үздэг хуудас бүрт, харин чат, админ, хуульчийн хуудсанд гарахгүй", () => {
    for (const p of ["/", "/geree", "/geree-bichuuleh", "/gomdol", "/huuli/IH/232", "/faq", "/minii-bichig", "/chatbot"]) expect(cornerShown(p), p).toBe(true);
    for (const p of [null, "/chat", "/admin", "/admin/stats", "/huulch"]) expect(cornerShown(p), String(p)).toBe(false);
  });

  it("isActive хэвээр", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/faq", "/")).toBe(false);
    expect(isActive("/services/geree", "/services/geree")).toBe(true);
    expect(isActive(null, "/")).toBe(false);
  });
});

describe("sitemap", () => {
  it("зөвхөн одоо байгаа хуудсууд, дээр нь хууль бүрийн хуудас", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    const fixed = ["/", "/services/geree", "/services/gomdol", "/zaalt", "/chat", "/huuli", "/zaavar", "/faq", "/privacy", "/terms"].map((p) => `${SITE_URL}${p}`);
    expect(urls.slice(0, fixed.length)).toEqual(fixed);
    for (const u of urls.slice(fixed.length)) expect(u.startsWith(`${SITE_URL}/huuli/`)).toBe(true);
  });
});
