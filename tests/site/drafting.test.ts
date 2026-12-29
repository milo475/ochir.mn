import { readFileSync } from "node:fs";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FaqPage, { generateMetadata as faqMeta } from "@/app/faq/page";
import HomePage from "@/app/page";
import PrivacyPage, { generateMetadata as privacyMeta } from "@/app/privacy/page";
import { GET as ogImage } from "@/app/services/geree-bichuuleh/og/route";
import DraftServicePage, { generateMetadata as landingMeta } from "@/app/services/geree-bichuuleh/page";
import sitemap from "@/app/sitemap";
import TermsPage, { generateMetadata as termsMeta } from "@/app/terms/page";
import { SAMPLE_CLAUSES, SAMPLE_DETAILS, SAMPLE_INPUT } from "@/components/bichuuleh/landing/sample";
import { loadDetails, saveDetails } from "@/components/bichuuleh/storage";
import { faqCategories } from "@/data/faq";
import { draftConfig } from "@/lib/bichuuleh/config";
import { draftInputZ } from "@/lib/bichuuleh/input";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { startDraft, withDraftType, type WizardState } from "@/lib/bichuuleh/start";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { verifyExtra } from "@/lib/bichuuleh/verify";
import { DOOR_CHOICES, restOf } from "@/lib/home/choices";
import { draftTypeParam } from "@/lib/home/type-param";
import { mainNav, serviceLinks } from "@/lib/nav";
import { siteDescription } from "@/lib/site";

/** «Гэрээ бичүүлэх»: хаалттай үед сайтын хаана ч гарахгүй, нээхэд нүүр, цэс, асуулт, нөхцөлд гарна (BICHUULEH_ENABLED) */
const html = (el: ReactElement) => renderToStaticMarkup(el);
const text = (s: string) =>
  s
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ")
    .replace(/\s+/g, " ");
const env = (v: string | undefined) => vi.stubEnv("BICHUULEH_ENABLED", v);
const NEW = /гэрээ бичүүлэх|geree-bichuuleh|бэлэн гэрээ/i;

beforeEach(() => env(undefined));
afterEach(() => vi.unstubAllEnvs());

describe("хаалттай үед", () => {
  it.each([undefined, "0"])("BICHUULEH_ENABLED=%s: нүүр, цэс, асуулт, sitemap, тайлбарт огт дурдахгүй", async (v) => {
    env(v);
    const { enabled } = draftConfig();
    for (const el of [await HomePage(), createElement(FaqPage)]) expect(html(el)).not.toMatch(NEW);
    expect(JSON.stringify([mainNav(enabled), serviceLinks(enabled), faqCategories(enabled), siteDescription(enabled), sitemap(), faqMeta()])).not.toMatch(NEW);
  });

  it("нээж үзээгүй бол нөхцөл, нууцлалд ч байхгүй", () => {
    for (const P of [TermsPage, PrivacyPage]) expect(html(createElement(P))).not.toMatch(NEW);
    expect(JSON.stringify([termsMeta(), privacyMeta()])).not.toMatch(NEW);
  });

  it.each([undefined, "0"])("BICHUULEH_ENABLED=%s: танилцуулга, хуваалцах зураг байхгүй мэт (404), гарчиг ч задлахгүй", async (v) => {
    env(v);
    expect(() => DraftServicePage()).toThrow(/NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/);
    expect(landingMeta()).toEqual({});
    expect((await ogImage()).status).toBe(404);
  });

  it("нээх тохиргоо ажиллах үед уншигддаг тул бүх хуудас хүсэлт бүрт үүснэ", () => {
    for (const f of ["app/layout.tsx", "app/sitemap.ts", "app/opengraph-image.tsx", "app/services/geree-bichuuleh/og/route.tsx"]) {
      expect(readFileSync(f, "utf8"), f).toContain('export const dynamic = "force-dynamic"');
    }
  });
});

describe("нээлттэй үед", () => {
  beforeEach(() => env("1"));

  it("нүүр: бүлгүүд цэсний нэр, дараалалтай ижил; маягт руу товч, төрөл бүрийн линктэй", async () => {
    const home = html(await HomePage());
    const groups = [...home.matchAll(/data-service="([^"]+)"/g)].map((m) => m[1]);
    expect(groups).toEqual(mainNav(true).filter((n) => n.href.startsWith("/services/")).map((n) => n.label));
    expect(groups).toContain("Гэрээ бичүүлэх");
    for (const c of DOOR_CHOICES["/geree-bichuuleh"]) expect(home).toContain(`href="/geree-bichuuleh?type=${c.type}"`);
    expect(text(home)).toMatch(/15 000₮/);
    expect(home).toContain('data-doc="Гэрээ"');
    expect(home).toContain('href="/services/geree-bichuuleh#sample"');
  });

  it("гэрээний төрөл бүр нүүрэнд товчоор эсвэл «Бас:» мөрөнд, танилцуулгад картаар", () => {
    const shown = DOOR_CHOICES["/geree-bichuuleh"].map((c) => c.type as string);
    expect(shown.length + restOf("/geree-bichuuleh").length).toBe(DRAFT_TYPES.length);
    const page = html(createElement(DraftServicePage));
    for (const c of CONTRACTS) expect(page).toContain(`href="/geree-bichuuleh?type=${c.type}"`);
    expect(text(page)).not.toMatch(/100 ?%|баталгаатай ялна|хуульч бичсэн/i);
  });

  it("цэс, асуулт, sitemap", () => {
    expect(mainNav(true).map((n) => n.label)).toEqual(["Нүүр", "Гэрээ шалгах", "Гэрээ бичүүлэх", "Гомдол бичих", "Миний бичгүүд", "Асуулт"]);
    expect(faqCategories(true).map((c) => c.id)).toEqual(["general", "geree", "bichuuleh", "gomdol"]);
    expect(sitemap().map((e) => e.url).join(" ")).toContain("/services/geree-bichuuleh");
  });
});

describe("нөхцөл, нууцлал", () => {
  /** Гарчгийн дугаар дараалсан, текст доторх «N-р хэсэг» нь линкээрээ заасан хэсэгтэйгээ таарна */
  const check = (s: string, last: number) => {
    const heads = [...s.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => Number(/^\d+/.exec(text(m[1]!).trim())?.[0]));
    expect(heads).toEqual(Array.from({ length: last }, (_, i) => i + 1));
  };
  const no = (s: string, id: string) => Number(/^\d+/.exec(text(new RegExp(`<h2[^>]*id="${id}"[^>]*>([\\s\\S]*?)</h2>`).exec(s)![1]!).trim())![0]);

  it.each([[undefined, 11, 5], ["0", 12, 6], ["1", 12, 6]] as const)("BICHUULEH_ENABLED=%s: дугаарлалт, хэсэг хоорондын заалт таарна", (v, privacyLast, termsLast) => {
    env(v);
    const [privacy, terms] = [html(createElement(PrivacyPage)), html(createElement(TermsPage))];
    check(privacy, privacyLast);
    check(terms, termsLast);
    expect(text(privacy)).toContain(`устгуулахыг хүсвэл ${no(privacy, "delete")}-р хэсгийн дагуу`);
    for (const m of privacy.matchAll(/<a href="#([a-z-]+)"[^>]*>(?:<!-- -->)?(\d+)/g)) expect(Number(m[2]), m[1]).toBe(no(privacy, m[1]!));
    for (const m of terms.matchAll(/<a[^>]*href="\/privacy#([a-z-]+)"[^>]*>[^<]*?(\d+)-р/g)) expect(Number(m[2]), m[1]).toBe(no(privacy, m[1]!));
    expect(privacy.includes('id="geree-bichuuleh"')).toBe(v !== undefined);
    expect(terms.includes('id="geree-bichuuleh"')).toBe(v !== undefined);
  });
});

describe("нүүрнээс сонгосон төрөл (?type=)", () => {
  const base: WizardState = { type: null, answers: {}, situation: "" };
  const loan: WizardState = { type: "loan", answers: { amount: "100" }, situation: "x" };

  it("зөвхөн бидний бичдэг төрлийг авна", () => {
    expect(draftTypeParam("rental")).toBe("rental");
    for (const v of ["sale", "", undefined, ["loan"]]) expect(draftTypeParam(v)).toBeNull();
  });

  it("ноороггүй бол шууд асуулт руу, «сэргээлээ» гэхгүй", () => {
    expect(startDraft({ draft: null, preset: "work", base })).toEqual({ state: { ...base, type: "work" }, step: 1, restored: false });
    expect(startDraft({ draft: null, preset: null, base })).toBeNull();
  });

  it("ижил төрлийн ноорог үргэлжилнэ", () => {
    expect(startDraft({ draft: { step: 4, state: loan }, preset: "loan", base })).toEqual({ state: loan, step: 4, restored: true });
    expect(startDraft({ draft: { step: 0, state: loan }, preset: "loan", base })?.step).toBe(1);
  });

  it("өөр төрөл сонгоход өмнөх хариулт холилдохгүй, буцаж солиход алга болоогүй", () => {
    const at = startDraft({ draft: { step: 4, state: loan }, preset: "rental", base })!;
    expect(at).toMatchObject({ step: 1, restored: false, state: { type: "rental", answers: {}, situation: "" } });
    expect(withDraftType(at.state, "loan")).toEqual(loan);
  });

  it("зөвхөн төрлөө сонгосон ноорог бол «сэргээлээ» гэхгүй", () => {
    const only: WizardState = { type: "loan", answers: {}, situation: "" };
    expect(startDraft({ draft: { step: 1, state: only }, preset: null, base })).toEqual({ state: only, step: 1, restored: false });
  });
});

describe("хөтөчид үлдэх нэр, хаяг", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("60 хоног өнгөрсөн бол уншихад сэргээхгүй, хөтчөөс бүр устгана; шинэ нь хэвээр", () => {
    const m = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
    saveDetails("fresh", SAMPLE_DETAILS);
    expect(loadDetails("fresh").a.name).toBe(SAMPLE_DETAILS.a.name);
    const [key] = [...m.keys()];
    m.set(key!, JSON.stringify({ at: Date.now() - 61 * 86_400_000, d: SAMPLE_DETAILS }));
    expect(loadDetails("fresh").a.name).toBe("");
    expect(m.size).toBe(0);
  });
});

describe("жишээ гэрээ", () => {
  it("хариулт нь маягтын шалгалтаар, нэмэлт заалт нь AI-ийнхтэй ижил шалгалтаар орно", () => {
    expect(draftInputZ.parse(SAMPLE_INPUT)).toEqual(SAMPLE_INPUT);
    const r = verifyExtra({ clauses: SAMPLE_CLAUSES.map(({ text: t, basis }) => ({ text: t, basis })), unused: [], questions: [], cautions: [], explanation: [] }, SAMPLE_INPUT, []);
    expect(r.clauses).toEqual(SAMPLE_CLAUSES);
  });
});
