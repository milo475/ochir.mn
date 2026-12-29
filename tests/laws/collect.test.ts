import { describe, expect, it } from "vitest";
import { inForce } from "@/lib/geree/laws/in-force";
import { memoryStore } from "@/lib/geree/store-memory";
import type { LawArticleData } from "@/lib/geree/types";
import { lawsOnce, readLaw, type LawsDeps } from "@/lib/laws/collect";
import { withDelays } from "@/lib/laws/delays";
import { lawLibrary } from "@/lib/laws/library";
import { parseLawList, readLawList } from "@/lib/laws/list";
import { memoryLawsStore } from "@/lib/laws/store-memory";

const row = (id: string, title: string, a: string, e: string, ok = true) =>
  `<div class="shine-huuli-content"><div data-block="title"><a href="https://legalinfo.mn/mn/detail?lawId=${id}" class="act-name fw-500">${title}</a></div><div data-block="enacteddate"><span> ${a}</span></div><div data-block="enforcementdate"><span>${e}</span></div><div data-block="inactive"><span>${ok ? '<i class="fa fa-check"></i>' : ""}</span></div></div>`;
const json = (rows: string[], total: number) => JSON.stringify({ Html: `<b>Нийт ${total}</b>${rows.join("")}`, word: "" });
const page = (articles: string, tab = "Эрх зүйн акт") =>
  `<html><ul class="nav-tabs"><li><a href="#bordered-tab1">${tab}</a></li></ul><div class="tab-pane" id="bordered-tab1"><div class="main-huuliin-content"><p>ХУУЛЬ</p>${articles}<p>МОНГОЛ УЛСЫН ИХ ХУРЛЫН ДАРГА Д.ДАРГА</p></div></div><div class="tab-pane" id="bordered-tab2"><div class="main-huuliin-content"><p>Article 1. Unofficial translation of the law text</p></div></div></html>`;
const p = (...lines: string[]) => lines.map((l) => `<p>${l}</p>`).join("");
const BODY = p("1 дүгээр зүйл.Зорилт", "1.1.Энэ хуулийн зорилт нь тодорхой харилцааг зохицуулахад оршино гэж бичсэн урт өгүүлбэр байна.");

function world() {
  let now = Date.parse("2026-12-29T04:00:00Z");
  const filler = Array.from({ length: 210 }, (_, i) => row(String(1000 + i), `ТУРШИЛТЫН ${"АБВГДЕЖЗИК"[i % 10]}${i} ТУХАЙ`, "2010-01-01", "2010-01-01"));
  const s = { rows: [row("226", "ГЭР БҮЛИЙН ТУХАЙ", "1999-06-11", "1999-08-01"), row("900", "ГЭР БҮЛИЙН ТУХАЙ /Шинэчилсэн найруулга/", "2026-07-03", ""), ...filler], pages: new Map<string, string>(), told: [] as string[], fetched: [] as string[] };
  s.pages.set("900", page(p("1 дүгээр зүйл.Зорилт", "1.1.Шинэ хуулийн зорилт нь гэр бүлийн харилцааг шинээр зохицуулахад оршино гэсэн урт өгүүлбэр.", "86 дугаар зүйл.Хууль хүчин төгөлдөр болох", "86.1.Энэ хуулийг 2027 оны 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө.")));
  const store = memoryLawsStore();
  const d: LawsDeps = {
    store,
    now: () => new Date(now),
    notify: async (t) => void s.told.push(t),
    postList: async (b) => (new URLSearchParams(b).get("filtercategorytypeid") === "26" ? json([row("367", "МОНГОЛ УЛСЫН ҮНДСЭН ХУУЛЬ", "1992-01-13", "1992-02-12")], 1) : json(new URLSearchParams(b).get("page") === "1" ? s.rows : [], s.rows.length)),
    fetchHtml: async (u) => {
      const id = u.split("lawId=")[1]!;
      s.fetched.push(id);
      return s.pages.get(id) ?? page(BODY);
    },
  };
  const run = async () => {
    for (let i = 0; i < 400; i++) {
      if ((await lawsOnce(d)) === "idle") return;
      now += 15_000;
    }
    throw new Error("дуусахгүй байна");
  };
  return { s, d, store, run, skip: (days: number) => void (now += days * 86_400_000) };
}

describe("жагсаалт", () => {
  it("мөр, огноо, «хүчинтэй» тэмдэг, нийт тоо", () => {
    expect(parseLawList(json([row("1", "А &quot;Б&quot; ТУХАЙ", "2007-02-06", ""), row("2", "ХҮЧИНГҮЙ", "2001-01-01", "", false)], 969))).toEqual({ total: 969, laws: [{ id: "1", title: 'А "Б" ТУХАЙ', enactedAt: "2007-02-06", effectiveAt: "" }] });
  });
  it("сайт хуудас дамнахдаа давтаж, орхисон бол эсрэг дарааллаар нөхнө", async () => {
    const r = (i: string) => row(i, `Х ${i} ТУХАЙ`, "2010-01-01", "");
    const list = await readLawList(async (b) => {
      const q = new URLSearchParams(b);
      return json(q.get("page") !== "1" ? [] : (q.get("sortType") === "asc" ? ["1", "2", "2"] : ["3", "2", "1"]).map(r), 3);
    }, "27");
    expect(list.complete).toBe(true);
    expect(list.laws.map((l) => l.id).sort()).toEqual(["1", "2", "3"]);
  });
});

describe("цуглуулах", () => {
  it("бүгдийг уншаад, мөрдөгдөх өдрийг текстээс нь олж, өдрөө болоход өөрөө солино", async () => {
    const w = world();
    await w.run();
    const lib = lawLibrary({ store: w.store, core: memoryStore(), now: w.d.now });
    const family = async () => (await lib.laws()).filter((l) => l.title.startsWith("Гэр бүлийн"));
    expect(await family()).toEqual([{ code: "L226", title: "Гэр бүлийн тухай хууль", articles: 1, nextAt: "2027-01-01" }]);
    expect((await lib.articles(["L226-1"]))[0]).toMatchObject({ lawTitle: "Гэр бүлийн тухай хууль", lawNextAt: "2027-01-01", sourceUrl: "https://legalinfo.mn/mn/detail?lawId=226" });
    // Мөрдөгдөөгүй хуулийн зүйлийг дугаараар нь ч авахгүй
    expect(await lib.articles(["L900-1"])).toEqual([]);
    expect(w.s.told).toEqual(["📚 Хуулийн сан дүүрлээ: 212 хууль чатад бэлэн."]);
    w.skip(3);
    expect(await family()).toEqual([{ code: "L900", title: "Гэр бүлийн тухай хууль", articles: 2 }]);
  });
  it("жагсаалтаас хасагдсан хууль чатаас гарч, шинэ нь нэмэгдэж, эзэнд хэлнэ", async () => {
    const w = world();
    await w.run();
    w.s.rows = [...w.s.rows.filter((r) => !r.includes("lawId=1005")), row("901", "ШИНЭ ТУХАЙ", "2026-10-01", "2026-11-01")];
    w.s.told.length = 0;
    w.skip(8);
    await w.run();
    const codes = (await lawLibrary({ store: w.store, core: memoryStore(), now: w.d.now }).laws()).map((l) => l.code);
    expect(codes).toContain("L901");
    expect(codes).not.toContain("L1005");
    expect(w.s.told[0]).toMatch(/\+ Шинэ тухай хууль \(2026-10-01\)\n− Туршилтын/);
  });
  it("богиноссон, хүчингүй гэсэн, уншигдахгүй хуудас: өмнөх хуулбар хэвээр", async () => {
    const w = world();
    w.s.pages.set("1000", page(BODY + p("2 дугаар зүйл.Нөгөө", `2.1.${"Урт заалт. ".repeat(40)}`)));
    await w.run();
    w.skip(8);
    w.s.pages.set("1000", page(BODY));
    w.s.told.length = 0;
    await w.run();
    const r = (await w.store.all()).find((x) => x.id === "1000")!;
    expect(r.error).toMatch(/богиноссон/);
    expect(r.articleCount).toBe(2);
    expect(w.s.told.join()).toMatch(/Туршилтын а0 тухай хууль — текст огцом богиноссон/);
    expect(() => readLaw(page(BODY, "Хүчингүй эрх зүйн акт"), { id: "1", chars: 0 })).toThrow(/хүчингүй/);
    expect(() => readLaw("<html></html>", { id: "1", chars: 0 })).toThrow(/уншигдсангүй/);
  });
  it("сайт унасан бол завсарлаж, эзэнд нэг л удаа хэлнэ", async () => {
    const w = world();
    w.d.postList = async () => Promise.reject(new Error("HTTP 503"));
    for (let i = 0; i < 40; i++) {
      await lawsOnce(w.d);
      w.skip(0.6);
    }
    expect(w.s.told).toHaveLength(1);
  });
});

describe("хойшлуулсан заалт", () => {
  it("«энэ хуулийн 7.1.6, 13.4 … 2027 оны … өдрөөс»: тэр өдөр болтол хасна", () => {
    const art = (n: string, nums: string[]): LawArticleData => ({ id: `L1-${n}`, lawCode: "L1", number: n, title: "Т", paragraphs: nums.map((num) => ({ num, text: `заалт ${num}`, notes: [] })), text: "", sourceUrl: "u" });
    const last = art("23", ["23.1"]);
    last.paragraphs[0]!.text = "Энэ хуулийн 7.1.6 дахь заалт, 13.4 дэх хэсэг, 15 дугаар зүйлийг 2027 оны 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө.";
    const list = withDelays([art("7", ["7.1.5", "7.1.6"]), art("13", ["13.4"]), art("15", ["15.1", "15.2"]), last]);
    const nums = (at: string) => inForce(list, new Date(at)).flatMap((a) => a.paragraphs.map((x) => x.num));
    expect(nums("2026-12-29T00:00:00Z")).toEqual(["7.1.5", "23.1"]);
    expect(nums("2027-01-02T00:00:00Z")).toEqual(["7.1.5", "7.1.6", "13.4", "15.1", "15.2", "23.1"]);
  });
});
