import { describe, expect, it } from "vitest";
import { lawLibraryStatus, maybeAutoSync, syncLaws } from "@/lib/geree/laws/sync";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { memoryStore } from "@/lib/geree/store-memory";
import type { GereeStore } from "@/lib/geree/store";

/** legalinfo.mn-ийн бүтэцтэй HTML — `numbers` зүйлтэй */
function lawHtml(title: string, numbers: number[]): string {
  const body = numbers
    .map((n) => `<div class="msg_head"><p>${n} дүгээр зүйл. Гарчиг ${n}</p><a class="print-btn">Хэвлэх</a><p>${n}.1.Энэ бол ${n} дүгээр зүйлийн нэгдүгээр хэсгийн текст юм.</p></div>`)
    .join("\n");
  return `<!DOCTYPE html><html><head><title>${title}</title></head><body><div class="main-huuliin-content">${body}</div></body></html>`;
}
const flatHtml = (title: string) =>
  `<html><head><title>${title}</title></head><body><div class="main-huuliin-content"><p>1.Захиалагч хүсвэл бүртгэлийн байгууллага 2 ажлын өдөрт шалгана.</p><p>2.Тогтоолыг баталсугай.</p></div></body></html>`;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const GOOD: Record<string, string> = {
  IH: lawHtml("ИРГЭНИЙ ХУУЛЬ", range(1, 553)),
  HT: lawHtml("ХӨДӨЛМӨРИЙН ТУХАЙ", range(1, 166)),
  ZG406: flatHtml("ТОГТООЛ"),
  HEHT: lawHtml("ХЭРЭГЛЭГЧИЙН ЭРХИЙГ ХАМГААЛАХ ТУХАЙ ХУУЛЬ", range(1, 21)),
  DT: lawHtml("ДААТГАЛЫН ТУХАЙ", range(1, 85)),
  HHT: lawHtml("ХАРИЛЦАА ХОЛБООНЫ ТУХАЙ", range(1, 33)),
  IHSH: lawHtml("ИРГЭНИЙ ХЭРЭГ ШҮҮХЭД ХЯНАН ШИЙДВЭРЛЭХ ТУХАЙ", range(1, 195)),
};
const urlOf = (code: string) => LAW_SOURCES.find((s) => s.code === code)!.url;
const codeOf = (url: string) => LAW_SOURCES.find((s) => s.url === url)!.code;

function deps(store: GereeStore, pages: Record<string, string> = GOOD, now = new Date("2026-12-14T03:00:00Z")) {
  const fetched: string[] = [];
  const notes: string[] = [];
  return {
    fetched,
    notes,
    d: {
      store,
      now: () => now,
      notify: async (t: string) => void notes.push(t),
      fetchHtml: async (url: string) => {
        fetched.push(url);
        await new Promise((r) => setTimeout(r, 5));
        return pages[codeOf(url)]!;
      },
    },
  };
}

describe("syncLaws", () => {
  it("зөв HTML → санд хадгална", async () => {
    const store = memoryStore();
    const { d, notes } = deps(store);
    const r = await syncLaws(d, ["IH"]);
    expect(r).toEqual([{ code: "IH", ok: true, count: 553 }]);
    expect(await store.articles(["IH-232", "IH-553"])).toHaveLength(2);
    expect((await store.lawSources())[0]).toMatchObject({ code: "IH", articleCount: 553, error: null, url: urlOf("IH") });
    expect(notes).toEqual([]);
  });

  it("тасархай HTML → хуучин сан үлдэнэ, алдаа бичигдэнэ, Telegram нэг удаа", async () => {
    const store = memoryStore();
    await syncLaws(deps(store).d, ["IH"]);
    const bad = deps(store, { ...GOOD, IH: lawHtml("ИРГЭНИЙ ХУУЛЬ", range(1, 100)) });
    const r = await syncLaws(bad.d, ["IH"]);
    expect(r[0]).toMatchObject({ code: "IH", ok: false, count: 100 });
    expect(await store.articles(["IH-500"])).toHaveLength(1);
    expect((await store.lawSources())[0]).toMatchObject({ articleCount: 553 });
    expect((await store.lawSources())[0]!.error).toMatch(/100/);
    expect(bad.notes).toHaveLength(1);
    expect(bad.notes[0]).toMatch(/^⚠️ Хуулийн сан шинэчлэгдсэнгүй: Иргэний хууль — /);
  });

  it("шаардлагатай зүйл дутвал (тоо хангалттай ч) татгалзана", async () => {
    const store = memoryStore();
    const noArt232 = range(1, 553).filter((n) => n !== 232);
    const { d, notes } = deps(store, { ...GOOD, IH: lawHtml("ИРГЭНИЙ ХУУЛЬ", noArt232) });
    const r = await syncLaws(d, ["IH"]);
    expect(r[0]!.ok).toBe(false);
    expect(r[0]!.error).toContain("IH-232");
    expect(await store.articles(["IH-1"])).toHaveLength(0);
    expect(notes).toHaveLength(1);
  });

  it("татаж чадаагүй бол бусдыг үргэлжлүүлнэ", async () => {
    const store = memoryStore();
    const { d } = deps(store);
    const failing = { ...d, fetchHtml: async (url: string) => (codeOf(url) === "HT" ? Promise.reject(new Error("503")) : d.fetchHtml(url)) };
    const r = await syncLaws(failing);
    expect(r.map((x) => [x.code, x.ok])).toEqual(LAW_SOURCES.map((s) => [s.code, s.code !== "HT"]));
  });

  // Хууль хүчингүй болбол legalinfo.mn хуудсыг устгадаггүй — зөвхөн табыг «Хүчингүй эрх зүйн акт» болгодог
  it("legalinfo.mn дээр хүчингүй гэж тэмдэглэгдсэн хуулийг хадгалахгүй, хуучин сан үлдэнэ", async () => {
    const store = memoryStore();
    await syncLaws(deps(store).d, ["HT"]);
    const tab = '<ul class="nav nav-tabs"><li class="nav-item"><a href="#bordered-tab1" class="nav-link active">Хүчингүй эрх зүйн акт</a></li></ul>';
    const repealed = deps(store, { ...GOOD, HT: GOOD.HT!.replace("<body>", `<body>${tab}`) });
    const r = await syncLaws(repealed.d, ["HT"]);
    expect(r[0]).toMatchObject({ code: "HT", ok: false });
    expect(r[0]!.error).toContain("хүчингүй");
    expect((await store.lawSources())[0]).toMatchObject({ code: "HT", articleCount: 166 });
    expect(repealed.notes).toHaveLength(1);
  });

  it("шинэ эх сурвалжууд: Хэрэглэгчийн эрх, Даатгал, Харилцаа холбооны хууль", () => {
    expect(LAW_SOURCES.map((s) => [s.code, s.lawId])).toEqual([
      ["IH", "299"],
      ["HT", "16230709635751"],
      ["ZG406", "17909594590852"],
      ["HEHT", "551"],
      ["DT", "232"],
      ["HHT", "523"],
      ["IHSH", "302"],
    ]);
  });
});

describe("lawLibraryStatus", () => {
  it("бүх шаардлагатай зүйл байх хүртэл ready=false", async () => {
    const store = memoryStore();
    let s = await lawLibraryStatus(store);
    expect(s.ready).toBe(false);
    expect(s.missing).toContain("IH-232");
    await syncLaws(deps(store).d, ["IH", "HT", "ZG406", "HEHT", "DT"]);
    s = await lawLibraryStatus(store);
    expect(s.ready).toBe(false);
    // Нийтлэг дүрмүүдийн эшилсэн зүйлсээс үлдсэн хуулийнх нь л дутуу
    expect(s.missing.length).toBeGreaterThan(0);
    expect(s.missing.filter((id) => !id.startsWith("IHSH-"))).toEqual([]);
    await syncLaws(deps(store).d, ["HHT", "IHSH"]);
    s = await lawLibraryStatus(store);
    expect(s).toMatchObject({ ready: true, missing: [] });
    expect(s.sources).toHaveLength(LAW_SOURCES.length);
  });
});

describe("maybeAutoSync", () => {
  const DAY = 86_400_000;
  async function storeSyncedAt(at: Date) {
    const store = memoryStore();
    await syncLaws(deps(store, GOOD, at).d);
    return store;
  }

  it("8 хоногийн өмнө татсан бол дахин татна; 2 хоногийнх бол үгүй", async () => {
    const now = new Date("2026-12-14T03:00:00Z");
    const old = deps(await storeSyncedAt(new Date(now.getTime() - 8 * DAY)), GOOD, now);
    await maybeAutoSync(old.d);
    expect(old.fetched).toHaveLength(LAW_SOURCES.length);
    const fresh = deps(await storeSyncedAt(new Date(now.getTime() - 2 * DAY)), GOOD, now);
    await maybeAutoSync(fresh.d);
    expect(fresh.fetched).toHaveLength(0);
  });

  it("хэзээ ч татаагүй бол татна; зэрэг 2 дуудлага → нэг л удаа", async () => {
    const x = deps(memoryStore());
    await Promise.all([maybeAutoSync(x.d), maybeAutoSync(x.d)]);
    expect(x.fetched).toHaveLength(LAW_SOURCES.length);
    expect((await lawLibraryStatus(x.d.store)).ready).toBe(true);
  });

  it("сүүлийн 24 цагт алдаа гарсан бол дахин оролдохгүй (Telegram-ыг үерлэхгүй)", async () => {
    const now = new Date("2026-12-14T03:00:00Z");
    const store = memoryStore();
    await store.recordLawError("IH", "татаж чадсангүй", new Date(now.getTime() - 3_600_000));
    const x = deps(store, GOOD, now);
    await maybeAutoSync(x.d);
    expect(x.fetched.map(codeOf)).toEqual(LAW_SOURCES.map((s) => s.code).filter((c) => c !== "IH"));
  });
});
