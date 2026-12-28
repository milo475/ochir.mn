import { describe, expect, it, vi } from "vitest";
import { COLLECT, collectOnce, collectPause, listUrl, SiteRefused, type CollectDeps } from "@/lib/cases/collect";
import { memoryCasesStore } from "@/lib/cases/store-memory";

const decision = (id: number) => `<h6>Холбоотой шийдвэрүүд</h6><th>Шүүх</th><td>Шүүх ${id}</td><th>Дугаар</th><td>1/ШШ2026/${id}</td><th>Огноо</th><td>2026-01-01</td><div id="printableArea"><p>ТОГТООХ НЬ:</p><p>1. Иргэний хуулийн 318 дугаар зүйлийн 318.1-д зааснаар 800,000 төгрөгийг гаргуулж олгосугай.</p></div>`;
const list = (ids: number[], count: number) => JSON.stringify({ view: ids.map((i) => `<tr><td><a href="/single_case/${i}">Шүүх</a></td><td>2026-01-01</td><td>1/ШШ2026/${i}</td></tr>`).join(""), count });

/** Төрөл бүрт `n` шийдвэртэй сайт, хуудсанд 10 */
function site(n: number) {
  const ids = new Map(COLLECT.map((c) => [c.type, Array.from({ length: n }, (_, i) => c.type * 1000 + i)]));
  const fetchText = vi.fn(async (url: string) => {
    const u = new URL(url);
    if (u.pathname.startsWith("/single_case/")) return decision(Number(u.pathname.split("/")[2]));
    const all = ids.get(Number(u.searchParams.get("zuil[]")))!;
    const page = Number(u.searchParams.get("page"));
    return list(all.slice((page - 1) * 10, page * 10), all.length);
  });
  return { ids, fetchText };
}
const deps = (fetchText: CollectDeps["fetchText"]) => {
  const clock = { at: new Date("2026-12-28T00:00:00Z").getTime() };
  const d = { store: memoryCasesStore(), fetchText, now: () => new Date(clock.at), notify: vi.fn(async () => undefined) } satisfies CollectDeps;
  return { d, clock };
};
async function drain(d: CollectDeps, max = 2000) {
  for (let i = 0; i < max; i += 1) if ((await collectOnce(d)) === "idle") return i;
  throw new Error("дуусахгүй");
}

describe("шийдвэр цуглуулах", () => {
  it("бүх төрлийг дүүргэж дуусна, хуудас бүрийг нэг удаа, дуудалт бүрт нэг хүсэлт", async () => {
    const s = site(23);
    const { d } = deps(s.fetchText);
    const steps = await drain(d);
    expect(await d.store.counts()).toEqual({ found: 23 * COLLECT.length, read: 23 * COLLECT.length, failed: 0, latest: "2026-01-01" });
    expect(s.fetchText).toHaveBeenCalledTimes(steps);
    expect(steps).toBe((23 + 3) * COLLECT.length);
    expect((await d.store.states()).every((x) => x.filled && x.total === 23)).toBe(true);
  });

  it("маргааш нь зөвхөн шинээр гарсныг", async () => {
    const s = site(12);
    const { d, clock } = deps(s.fetchText);
    await drain(d);
    s.ids.get(7)!.unshift(...Array.from({ length: 11 }, (_, i) => 500000 + i));
    s.fetchText.mockClear();
    expect(await collectOnce(d)).toBe("idle");
    clock.at += 25 * 3600_000;
    await drain(d);
    expect((await d.store.counts()).found).toBe(12 * COLLECT.length + 11);
    // Төрөл бүрт нэг хуудас, 7-д хоёр дахь хуудас, шинэ 11 шийдвэр
    expect(s.fetchText).toHaveBeenCalledTimes(COLLECT.length + 1 + 11);
  });

  it("сайт татгалзвал уртсах завсарлага; эзэнд нэг л удаа хэлнэ; хуучин нь хэвээр", async () => {
    let down = false;
    const s = site(2);
    const { d, clock } = deps(async (u) => {
      if (down) throw new SiteRefused("HTTP 403");
      return s.fetchText(u);
    });
    await collectOnce(d);
    await collectOnce(d);
    down = true;
    expect(await collectOnce(d)).toEqual({ failed: "HTTP 403" });
    expect(await collectOnce(d)).toBe("paused");
    const waits: number[] = [];
    for (let i = 0; i < 12; i += 1) {
      waits.push(collectPause(d.store, d.now()).until - clock.at);
      clock.at = collectPause(d.store, d.now()).until;
      await collectOnce(d);
    }
    expect(waits[0]).toBe(5 * 60_000);
    expect(waits[1]).toBe(10 * 60_000);
    expect(Math.max(...waits)).toBe(12 * 3600_000);
    expect(d.notify).toHaveBeenCalledTimes(1);
    expect((await d.store.counts()).read).toBe(1);
    down = false;
    clock.at = collectPause(d.store, d.now()).until;
    await drain(d);
    expect(collectPause(d.store, d.now()).failures).toBe(0);
  });

  it("нэг эвдэрсэн хуудас бусдыг зогсоохгүй: 3 оролдоод алгасна", async () => {
    const s = site(2);
    const { d, clock } = deps(async (u) => (u.includes("/single_case/7000?") ? "<html>эвдэрсэн</html>" : s.fetchText(u)));
    for (let i = 0; i < 500; i += 1) {
      if ((await collectOnce(d)) === "idle") break;
      clock.at += 10_000;
    }
    expect(await d.store.counts()).toMatchObject({ failed: 1, read: 2 * COLLECT.length - 1 });
  });

  it("зорилтот тоо ~14 700; хаяг нь зөвхөн иргэний анхан шат", () => {
    expect(COLLECT.reduce((n, c) => n + c.want, 0)).toBeGreaterThanOrEqual(14700);
    const u = new URL(listUrl(7, 3, new Date("2026-12-28T00:00:00Z")));
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ id: "1", court_cat: "1", page: "3", "zuil[]": "7", daterange: "2020/01/01 - 2026/12/28" });
  });
});
