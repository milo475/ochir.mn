import { describe, expect, it } from "vitest";
import { faqCategories } from "@/data/faq";
import { FAQ_EXAMPLES } from "@/lib/faq-search";
import { FLOW_KEYS, flowOf } from "@/lib/gomdol/v3/flow";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { arrival, type Arrival } from "@/lib/stats/arrival";
import { eventKeys, type StatEvent } from "@/lib/stats/events";
import { cleanSearch } from "@/lib/stats/search";
import { FORM_STEPS } from "@/lib/stats/form-steps";
import { contactOf, deviceOf, refineSource, sourceOf } from "@/lib/stats/visitor";
import { instagramDmUrl, messengerUrl, phoneHref } from "@/lib/site";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const FB = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]";
const PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const faq = faqCategories(true);
const keys = (e: StatEvent | object, ua = IPHONE) => eventKeys(e, { ua, now: new Date("2026-12-28T05:10:00Z"), faq });

describe("eventKeys", () => {
  it("зочлолтын эхлэл: хуудас, эх сурвалж, төхөөрөмж, цаг", () => {
    expect(keys({ t: "view", p: "/", s: "google" }, PC)).toEqual(["view:/", "entry:/", "src:google", "dev:desktop", "hour:13"]);
  });
  it("үргэлжлэл: зөвхөн шилжилт, шинэ зочлолт биш", () => {
    expect(keys({ t: "view", p: "/geree", f: "/", s: "google" })).toEqual(["view:/geree", "go:/>/geree"]);
  });
  it("апп доторх хөтөч эх сурвалжаа хэлээгүй бол User-Agent-аас", () => {
    expect(keys({ t: "view", p: "/", s: "direct" }, FB)).toContain("src:facebook");
    expect(keys({ t: "start", v: "geree", y: "rental", s: "direct" }, FB)).toEqual(["geree:start", "pick:geree:rental", "srcstart:facebook"]);
  });
  it("эхэлсэн: танихгүй төрөл, эх сурвалжийг орхиод эхэлснийг тоолно", () => {
    expect(keys({ t: "start", v: "gomdol", y: "<script>", s: "x" })).toEqual(["gomdol:start"]);
  });
  it("алхам, алдаа, гүн, холбоо", () => {
    expect(keys({ t: "step", v: "margaan", f: "kind", n: "q.lent" })).toEqual(["pass:margaan:kind", "reach:margaan:q.lent"]);
    expect(keys({ t: "step", v: "gomdol", f: "kind", n: "q.lent" })).toEqual(["pass:gomdol:kind", "reach:gomdol:q.lent"]);
    expect(keys({ t: "block", v: "margaan", n: "contract" })).toEqual(["block:margaan:contract"]);
    expect(keys({ t: "depth", p: "/", d: [50, 25, 33] })).toEqual(["depth:/:25", "depth:/:50"]);
    expect(keys({ t: "contact", c: "phone", p: "/faq" })).toEqual(["contact:phone", "contactat:/faq"]);
  });
  it("хуурамч, танихгүй утга юу ч нэмэхгүй — төлсөн тоог хөтчөөс нэмэх боломжгүй", () => {
    for (const e of [null, 5, "x", {}, { k: "gomdol:paid" }, { t: "paid", v: "gomdol" }, { t: "view", p: "/admin" }, { t: "view", p: "/", f: "/admin" }, { t: "step", v: "gomdol" }, { t: "step", v: "gomdol", n: "contract" }, { t: "block", v: "x", n: "type" }, { t: "depth", p: "/geree", d: [25] }, { t: "depth", p: "/", d: "25" }, { t: "contact", c: "viber" }, { t: "faq", q: "Миний бичсэн асуулт" }, { t: "__proto__", v: "gomdol" }])
      expect(keys(e as object), JSON.stringify(e)).toBeNull();
  });
  it("хайлт: олдсон эсэхийг сервер тогтооно; асуулт зөвхөн жагсаалтаас", () => {
    for (const w of FAQ_EXAMPLES) expect(keys({ t: "search", q: w })).toEqual([`search:${w}`]);
    expect(keys({ t: "search", q: "  Визний УРИЛГА! " })).toEqual(["miss:визний урилга"]);
    expect(keys({ t: "faq", q: faq[0]!.items[0]!.q })).toEqual([`faq:${faq[0]!.items[0]!.q}`]);
  });
});

describe("cleanSearch — хүний мэдээлэл хадгалахгүй", () => {
  it("утас, регистр, данс, и-мэйл, урт өгүүлбэр, хэт богино → null", () => {
    for (const q of ["6606-6688", "6 6 0 6", "АА12345678", "bat@mail.mn", "миний ах мөнгө зээлээд одоо болтол өгөхгүй байна", "а".repeat(41), "яа", "   "]) expect(cleanSearch(q), q).toBeNull();
  });
  it("заалтын дугаар, ердийн үг үлдэнэ", () => {
    expect(cleanSearch("Барьцаа  буцаах?")).toBe("барьцаа буцаах");
    expect(cleanSearch("алданги 0.5")).toBe("алданги 0 5");
  });
});

describe("FORM_STEPS — маягттай зөрөхгүй", () => {
  it("маягт дээр гарч болох асуулт бүр жагсаалтад бий, давхардсан алхамгүй", () => {
    const margaan = FORM_STEPS.margaan.map((s) => s.id);
    for (const k of FLOW_KEYS) for (const q of flowOf(k)!.questions) expect(margaan).toContain(`q.${q.id}`);
    const gomdol = FORM_STEPS.gomdol.map((s) => s.id);
    for (const k of FLOW_KEYS) for (const q of flowOf(k)!.questions) expect(gomdol).toContain(`q.${q.id}`);
    const draft = FORM_STEPS.bichuuleh.map((s) => s.id);
    for (const c of CONTRACTS) for (const q of c.questions) expect(draft).toContain(`q.${q.id}`);
    for (const s of Object.values(FORM_STEPS)) expect(new Set(s.map((x) => x.id)).size).toBe(s.length);
  });
  it("хамгийн урт үйлдэл ч хүлээн авах хэмжээнд (200) багтана", () => {
    const longest = Object.values(FORM_STEPS).flat().map((s) => s.id).sort((a, b) => b.length - a.length)[0]!;
    expect(JSON.stringify({ t: "step", v: "bichuuleh", f: longest, n: longest }).length).toBeLessThan(200);
    for (const q of faq.flatMap((c) => c.items)) expect(JSON.stringify({ t: "faq", q: q.q }).length, q.q).toBeLessThanOrEqual(200);
  });
});

describe("arrival", () => {
  const O = "https://ochirservice.com";
  const at = (o: Partial<Arrival>) => arrival({ page: "/", referrer: "", search: "", origin: O, navigation: "navigate", historyLength: 2, ...o });
  it("гаднаас → шинэ зочлолт, эх сурвалжтай", () => {
    expect(at({ referrer: "https://www.google.com/" })).toEqual({ source: "google" });
    expect(at({ historyLength: 1 })).toEqual({ source: "direct" });
    expect(at({ referrer: "https://ochirservice.com.evil.mn/" })).toEqual({ source: "other" });
  });
  it("сайт дотроос → үргэлжлэл; token нь гарахгүй", () => {
    expect(at({ page: "/faq", referrer: `${O}/gomdol/secret` })).toEqual({ from: "/gomdol/*" });
  });
  it("дахин ачаалсан, буцсан, шинэ цонхонд нээсэн → хөдөлсөнгүй", () => {
    expect(at({ navigation: "reload", referrer: "https://www.google.com/" })).toEqual({ from: "/" });
    expect(at({ navigation: "back_forward" })).toEqual({ from: "/" });
    expect(at({ page: "/terms", historyLength: 1 })).toEqual({ from: "/terms" });
    expect(at({ page: "/faq", historyLength: 1, referrer: `${O}/` })).toEqual({ from: "/faq" });
  });
  it("төлбөрөөс буцсан, хадгалсан линк → шинэ зочлолт биш", () => {
    expect(at({ page: "/geree/*", referrer: "https://pay.wire.mn/x" })).toEqual({ from: "/geree/*" });
    expect(at({ page: "/gomdol/*", historyLength: 1 })).toEqual({ from: "/gomdol/*" });
  });
});

describe("эх сурвалж, төхөөрөмж, холбоо", () => {
  it("sourceOf", () => {
    expect(sourceOf("https://l.facebook.com/", "")).toBe("facebook");
    expect(sourceOf("https://l.instagram.com/", "?fbclid=1")).toBe("instagram");
    expect(sourceOf("", "?fbclid=1")).toBe("facebook");
    expect(sourceOf("https://www.google.com/", "?utm_source=TikTok")).toBe("tiktok");
    expect(sourceOf("https://gemini.google.com/app", "")).toBe("ai");
    expect(sourceOf("https://chatgpt.com/", "")).toBe("ai");
    expect(sourceOf("https://www.google.mn/", "")).toBe("google");
    expect(sourceOf("https://notgoogle.com/", "")).toBe("other");
    expect(sourceOf("", "")).toBe("direct");
  });
  it("refineSource: мэдэгдэж байгаа эх сурвалжийг өөрчлөхгүй", () => {
    expect(refineSource("google", FB)).toBe("google");
    expect(refineSource("direct", "x [FBAN/MessengerForiOS;FBAV/1]")).toBe("messenger");
    expect(refineSource("direct", "x Instagram 312.0")).toBe("instagram");
    expect(refineSource("direct", PC)).toBe("direct");
  });
  it("deviceOf", () => {
    expect([IPHONE, PC, "Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Mozilla/5.0 (Linux; Android 14; SM-A546E) Chrome/131.0 Mobile Safari/537.36"].map(deviceOf)).toEqual(["mobile", "desktop", "tablet", "mobile"]);
  });
  it("contactOf: зөвхөн манай чат, утас", () => {
    expect([messengerUrl, instagramDmUrl, phoneHref, "/faq", "https://legalinfo.mn/x"].map(contactOf)).toEqual(["messenger", "instagram", "phone", null, null]);
  });
});
