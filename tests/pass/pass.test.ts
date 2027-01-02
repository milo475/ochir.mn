import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PassCard, PassDialog } from "@/components/chat/Pass";
import { tg } from "@/data/prices";
import { safeReturn } from "@/lib/account/google";
import { attention } from "@/lib/admin/attention";
import { moneyReport } from "@/lib/admin/money";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { fakeWire, type WirePort } from "@/lib/geree/wire";
import { passOpen } from "@/lib/pass/config";
import { PLANS } from "@/lib/pass/plans";
import { docsLeft, acceptPayment, cleanup, hasPass, markRefunded, orderPass, sweep, takePass, undoRefund, viewPass, type PassDeps } from "@/lib/pass/service";
import { passDocs, redeemDoc } from "@/lib/pass/docs";
import { ACCOUNT_GONE } from "@/lib/pass/store";
import { memoryPassStore } from "@/lib/pass/store-memory";

const DAY = 86_400_000;
const ME = "acc1";

function setup() {
  const clock = { at: Date.parse("2026-12-28T04:00:00Z") };
  const wire = fakeWire();
  const store = memoryPassStore();
  const sent: string[] = [];
  const d: PassDeps = { store, wire, now: () => new Date(clock.at), notify: async (t) => void sent.push(t), siteUrl: "https://x.mn", onSale: true };
  const pi = (r: Awaited<ReturnType<typeof orderPass>>) => {
    if (typeof r === "string") throw new Error(r);
    return new URL(r.url, "https://x.mn").searchParams.get("pi")!;
  };
  /** Захиалж, төлж, төлбөрийг мэдтэл */
  const buy = async (plan: "week" | "month" | "year", who = ME) => {
    wire.pay(pi(await orderPass(d, who, plan)));
    await sweep(d);
    return (await store.recent(1))[0]!;
  };
  const use = async (n: number, who = ME) => {
    for (let i = 0; i < n; i++) expect(await takePass(store, who, d.now())).not.toBeNull();
  };
  return { clock, wire, store, sent, d, pi, buy, use };
}

describe("багц: үнэ", () => {
  it("эзний тогтоосон үнэ, тоо", () => {
    expect([PLANS.week.priceMnt, PLANS.month.priceMnt, PLANS.year.priceMnt]).toEqual([49_000, 99_000, 300_000]);
    expect(Object.values(PLANS).map((p) => [p.quota, p.docs])).toEqual([[50, 3], [100, 6], [300, 20]]);
  });
  it("нэвтрэлт хаалттай, эсвэл CHAT_PASS=0 бол зарахгүй", () => {
    const env = { GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" };
    expect(passOpen(env)).toBe(true);
    expect(passOpen({})).toBe(false);
    expect(passOpen({ ...env, CHAT_PASS: "0" })).toBe(false);
  });
});

describe("багц: төлбөр", () => {
  it("төлөхөөс өмнө эрхгүй; төлсний дараа хугацаа, тоо, эзэнд мэдэгдэл", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "week"));
    expect(await hasPass(s.store, ME, s.d.now())).toBe(false);
    expect(await viewPass(s.d, ME)).toMatchObject({ open: [], pending: true });
    s.wire.pay(id);
    expect(await viewPass(s.d, ME)).toMatchObject({ open: [], pending: true }); // хуудас ачаалахад Wire-аас асуухгүй
    expect(await viewPass(s.d, ME, true)).toMatchObject({ pending: false, open: [{ plan: "week", left: 50, quota: 50, docsLeft: 3, docs: 3, renewsAt: null, endsAt: new Date(s.clock.at + 7 * DAY).toISOString() }] });
    expect(s.sent).toHaveLength(1);
    expect(s.sent[0]).toContain(tg(49_000));
    expect(s.sent[0]).not.toContain(ME);
    expect(await hasPass(s.store, "other", s.d.now())).toBe(false);
    s.clock.at += 7 * DAY;
    expect(await hasPass(s.store, ME, s.d.now())).toBe(false);
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
  });
  it("дахин дарахад ижил нэхэмжлэл; аль хэдийн төлсөн бол дахин төлүүлэхгүй; цуцлагдсан бол шинэ", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "month"));
    expect(s.pi(await orderPass(s.d, ME, "month"))).toBe(id);
    s.wire.pay(id);
    expect(await orderPass(s.d, ME, "year")).toBe("paid");
    expect((await s.store.listLive(ME, s.d.now())).map((r) => r.plan)).toEqual(["month"]);
    const t = setup();
    const first = t.pi(await orderPass(t.d, ME, "month"));
    const real = t.wire.retrievePaymentIntent;
    t.d.wire = { ...t.wire, retrievePaymentIntent: async (x) => ({ ...(await real(x)), ...(x === first ? { status: "canceled" } : {}) }) } as WirePort;
    expect(t.pi(await orderPass(t.d, ME, "month"))).not.toBe(first);
  });
  it("зэрэг шалгасан ч нэг л удаа төлсөнд тооцно", async () => {
    const s = setup();
    s.wire.pay(s.pi(await orderPass(s.d, ME, "week")));
    await Promise.all([sweep(s.d), viewPass(s.d, ME, true), viewPass(s.d, ME, true)]);
    expect(s.sent).toHaveLength(1);
  });
  it("зарахгүй үед шинэ захиалга авахгүй, авсан эрх хэвээр", async () => {
    const s = setup();
    await s.buy("month");
    s.d.onSale = false;
    expect(await orderPass(s.d, ME, "week")).toBe("closed");
    expect(await viewPass(s.d, ME)).toMatchObject({ onSale: false, open: [{ plan: "month" }] });
  });
  it("дүн таараагүй бол эрх нээгдэхгүй, эзэн шалгаад хүлээн авна", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "week"));
    s.wire.pay(id);
    const real = s.wire.retrievePaymentIntent;
    s.d.wire = { ...s.wire, retrievePaymentIntent: async (x) => ({ ...(await real(x)), amount: 100 }) } as WirePort;
    await sweep(s.d);
    s.clock.at += 2 * 60_000;
    await sweep(s.d);
    expect(await hasPass(s.store, ME, s.d.now())).toBe(false);
    const [o] = await s.store.listOwed(10);
    expect(o).toMatchObject({ error: PAYMENT_MISMATCH });
    expect(s.sent).toHaveLength(1);
    expect(attention([{ ...o!, svc: "pass", attempts: 0, resubmits: 0 }], s.d.now())[0]!.kind).toBe("mismatch");
    expect(await acceptPayment(s.d, o!.id)).toBe(true);
    expect(await hasPass(s.store, ME, s.d.now())).toBe(true);
    expect(await s.store.listOwed(10)).toEqual([]);
  });
  it("төлөөгүй захиалга хаагдах ч хожуу төлбөр алга болохгүй", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "week"));
    s.clock.at += DAY + 1;
    await cleanup(s.d);
    s.wire.pay(id);
    await sweep(s.d);
    expect(await hasPass(s.store, ME, s.d.now())).toBe(true);
  });
  it("бүртгэлээ устгасны дараа орсон төлбөр: эзэнд хэлнэ, буцааж болно", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "week"));
    s.store.orphan(ME);
    s.wire.pay(id);
    await sweep(s.d);
    const [o] = await s.store.listOwed(10);
    expect(o).toMatchObject({ error: ACCOUNT_GONE, accountId: null });
    expect(s.sent[0]).toContain("устсан");
    expect(attention([{ ...o!, svc: "pass", attempts: 0, resubmits: 0 }], s.d.now())[0]!.kind).toBe("refund");
    expect(await markRefunded(s.d, o!.id)).toBe(true);
    expect(await s.store.listOwed(10)).toEqual([]);
  });
});

describe("«Багц авах» товч нуугдах хүн", () => {
  it.each(["week", "month", "year"] as const)("%s: төлснөөс дуустал, асуулт нь дууссан ч; буцаасны дараа эргэж гарна", async (plan) => {
    const s = setup();
    const held = () => hasPass(s.store, ME, s.d.now());
    expect(await held()).toBe(false);
    const r = await s.buy(plan);
    await s.use(PLANS[plan].quota);
    expect(await held()).toBe(true);
    await markRefunded(s.d, r.id);
    expect(await held()).toBe(false);
    await undoRefund(s.d, r.id);
    s.clock.at += PLANS[plan].days * DAY - 1;
    expect(await held()).toBe(true);
    s.clock.at += 1;
    expect(await held()).toBe(false);
  });
});

describe("багц: асуултын тоо", () => {
  it("тоо дуустал тооцно, хариу гараагүй бол буцаана", async () => {
    const s = setup();
    const r = await s.buy("week");
    const t = await takePass(s.store, ME, s.d.now());
    expect(t!.left).toBe(49);
    await t!.refund();
    expect(await s.store.getById(r.id)).toMatchObject({ used: 0, usedTotal: 0 });
    await s.use(50);
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect(await hasPass(s.store, ME, s.d.now())).toBe(true);
  });
  it("өмнө нь авсан жилийн эрх: нөхцөл хэвээр, 30 хоног бүр 100 асуулт, бичиггүй", async () => {
    const s = setup();
    const start = s.clock.at;
    const r = await s.buy("year");
    await s.store.update(r.id, { quota: 100, periods: 12, docs: 0 } as never);
    await s.use(100);
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect((await viewPass(s.d, ME)).open[0]).toMatchObject({ left: 0, docs: 0, renewsAt: new Date(start + 30 * DAY).toISOString() });
    expect(await docsLeft(s.store, ME, s.d.now())).toBe(0);
    s.clock.at = start + 30 * DAY;
    expect((await takePass(s.store, ME, s.d.now()))!.left).toBe(99);
    s.clock.at = start + 335 * DAY;
    await s.use(100);
    s.clock.at = start + 364 * DAY;
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect((await viewPass(s.d, ME)).open[0]!.renewsAt).toBeNull();
    s.clock.at = start + 365 * DAY;
    expect((await viewPass(s.d, ME)).open).toEqual([]);
  });
  it("шинэ жилийн багц: бүтэн жилд 300 асуулт, шинэчлэгдэхгүй", async () => {
    const s = setup();
    await s.buy("year");
    await s.use(300);
    s.clock.at += 40 * DAY;
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect((await viewPass(s.d, ME)).open).toMatchObject([{ left: 0, docsLeft: 20, renewsAt: null }]);
  });
  it("асуулт, бичиг хоёулаа үлдсэн бол дараа нь залгана; аль нэг нь дууссан бол шууд эхэлж, үлдэгдэл хоёулаа харагдана", async () => {
    const s = setup();
    const start = s.clock.at;
    await s.buy("week");
    s.clock.at += DAY;
    await s.buy("month");
    expect(await viewPass(s.d, ME)).toMatchObject({ open: [{ plan: "week" }], next: { plan: "month", startsAt: new Date(start + 7 * DAY).toISOString(), endsAt: new Date(start + 37 * DAY).toISOString() } });
    const p = passDocs(s.store, s.d.now);
    for (let i = 0; i < 3; i++) expect(await p.take(ME)).not.toBeNull();
    expect(await p.take(ME)).toBeNull(); // эхлээгүй багцаас тооцохгүй
    s.clock.at = start + 7 * DAY;
    expect(await viewPass(s.d, ME)).toMatchObject({ open: [{ plan: "month", left: 100, docsLeft: 6 }], next: null });
    const t = setup();
    await t.buy("week");
    await t.use(50);
    t.clock.at += DAY;
    await t.buy("month");
    const v = await viewPass(t.d, ME);
    expect(v.open.map((a) => [a.plan, a.left, a.docsLeft])).toEqual([["week", 0, 3], ["month", 100, 6]]);
    expect(await docsLeft(t.store, ME, t.d.now())).toBe(9);
  });
  it("хуучин нөхцөлтэй төлөөгүй захиалгыг шинэ үнийн захиалгад дахин ашиглахгүй", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "month"));
    const [r] = await s.store.listPayable(new Date(0), 5, ME);
    await s.store.update(r!.id, { docs: 0 } as never);
    expect(s.pi(await orderPass(s.d, ME, "month"))).not.toBe(id);
  });
});

describe("багцаас бичиг эхлүүлэх", () => {
  const order = (x: Partial<{ accountId: string | null; paidAt: Date | null; status: string }> = {}) => ({ accountId: null, paidAt: null, status: "AWAITING_PAYMENT", ...x });
  it("тоо нь дуустал; зэрэг дарсан ч илүү тооцохгүй", async () => {
    const s = setup();
    await s.buy("week");
    const p = passDocs(s.store, s.d.now);
    const claim = vi.fn(async () => true);
    const all = await Promise.all(Array.from({ length: 5 }, () => redeemDoc(p, ME, order(), claim)));
    expect(all.filter((x) => x === "ok")).toHaveLength(3);
    expect(all.filter((x) => x === "none")).toHaveLength(2);
    expect(claim).toHaveBeenCalledTimes(3);
  });
  it("өөр хүний, хугацаа дууссан, төлсөн захиалгад багцаас хасахгүй; бусад нь түрүүлсэн, алдаа гарсан бол буцаана", async () => {
    const s = setup();
    const { endsAt } = await s.buy("week");
    s.clock.at += 6 * DAY;
    const p = passDocs(s.store, s.d.now);
    const claim = vi.fn(async () => true);
    expect(await redeemDoc(p, ME, null, claim)).toBe("not_found");
    expect(await redeemDoc(p, ME, order({ accountId: "other" }), claim)).toBe("not_found");
    expect(await redeemDoc(p, ME, order({ status: "EXPIRED" }), claim)).toBe("bad_state");
    expect(await redeemDoc(p, ME, order({ paidAt: s.d.now(), status: "PAID" }), claim)).toBe("ok");
    expect(await redeemDoc(undefined, ME, order(), claim)).toBe("none");
    expect(await redeemDoc(p, "other", order(), claim)).toBe("none");
    expect(claim).not.toHaveBeenCalled();
    await redeemDoc(p, ME, order(), async () => false);
    await expect(redeemDoc(p, ME, order(), async () => Promise.reject(new Error("db")))).rejects.toThrow("db");
    expect(await docsLeft(s.store, ME, s.d.now())).toBe(3);
    expect((await s.store.recent(1))[0]!.endsAt).toEqual(endsAt); // эхлээгүй оролдлого хугацаа сунгахгүй
  });
  it("бичиг гараагүй бол буцааж нэмж, дор хаяж 7 хоног үлдээнэ; болиход дахин тооцно", async () => {
    const s = setup();
    const r = await s.buy("week");
    const p = passDocs(s.store, s.d.now);
    const id = (await p.take(ME))!;
    expect(id).toBe(r.id);
    s.clock.at += 9 * DAY; // багц нь дууссан хойно
    await p.back(id);
    expect(await docsLeft(s.store, ME, s.d.now())).toBe(3);
    expect((await s.store.getById(id))!.endsAt).toEqual(new Date(s.clock.at + 7 * DAY));
    await p.again(id);
    expect(await docsLeft(s.store, ME, s.d.now())).toBe(2);
  });
});

it("буцаасан багц тэр дороо зогсож, орлогоос хасагдана; болиход сэргэнэ", async () => {
  const s = setup();
  const r = await s.buy("month");
  expect(await markRefunded(s.d, r.id)).toBe(true);
  expect(await markRefunded(s.d, r.id)).toBe(false);
  expect(await hasPass(s.store, ME, s.d.now())).toBe(false);
  const report = async () => moneyReport((await s.store.listPaid(new Date(0))).map((o) => ({ ...o, svc: "pass" as const, model: "" })), "7", s.d.now(), 3600).services.at(-1);
  expect(await report()).toMatchObject({ svc: "pass", refunded: 1, revenue: 0 });
  expect(await undoRefund(s.d, r.id)).toBe(true);
  expect(await report()).toMatchObject({ revenue: 99_000 });
});

it("нэвтэрсний дараа зөвхөн мэдэгдэх хуудас руу буцна", () => {
  for (const ok of ["/chat", "/chat?erh=week", "/chat?erh=year"]) expect(safeReturn(ok)).toBe(ok);
  for (const bad of ["/chat?erh=x", "/chat?erh=week&u=//evil.mn", "//evil.mn/chat", "/chat?erh=week\n"]) expect(safeReturn(bad)).toBe("/minii-bichig");
});

describe("дэлгэц", () => {
  const text = (e: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(e).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ");
  const none = { onSale: true, open: [], next: null, pending: false };
  it("зүүн доод хэсэг: гурван үнэ, тоо; хэмнэлт, хямдрал амлахгүй", () => {
    const t = text(createElement(PassCard, { pass: null, onSale: true, free: 3, onPick: vi.fn() }));
    for (const x of ["7 хоног", "1 сар", "1 жил", tg(49_000), tg(99_000), tg(300_000), "3 бичиг", "6 бичиг", "20 бичиг"]) expect(t).toContain(x);
    expect(t).not.toMatch(/хэмнэ|хямд|хязгааргүй/);
    expect(text(createElement(PassCard, { pass: none, onSale: false, free: 3, onPick: vi.fn() }))).toBe("");
  });
  it("багцтай хүнд үлдэгдэл, дугаар", () => {
    const pass = { ...none, open: [{ orderNo: "OS-ABC234", plan: "month" as const, left: 87, quota: 100, docsLeft: 5, docs: 6, endsAt: "2027-01-27T04:00:00Z", renewsAt: null }] };
    const t = text(createElement(PassCard, { pass, onSale: true, free: 3, onPick: vi.fn() }));
    for (const x of ["87", "OS-ABC234", "Багц нэмж авах", "бичиг үлдсэн"]) expect(t).toContain(x);
    const old = text(createElement(PassCard, { pass: { ...pass, open: [{ ...pass.open[0]!, docsLeft: 0, docs: 0 }] }, onSale: true, free: 3, onPick: vi.fn() }));
    expect(old).not.toContain("бичиг үлдсэн");
    expect(t).not.toContain(tg(49_000));
  });
  it("төлөхөөс өмнө: сунгагдахгүй, буцаалт, нөхцөл; нэвтрээгүй бол эхлээд нэвтэрнэ", () => {
    const html = (signedIn: boolean, drafting = true) => createElement(PassDialog, { box: { current: null }, plan: "year" as const, onPlan: vi.fn(), pass: null, signedIn, drafting, onPaid: vi.fn() });
    const t = text(html(true));
    for (const x of ["автоматаар сунгагдахгүй", "7 хоногийн дотор төлбөрийг бүтэн буцаана", `${tg(300_000)} төлөх`]) expect(t).toContain(x);
    expect(renderToStaticMarkup(html(true))).toContain('href="/terms#erh"');
    const guest = renderToStaticMarkup(html(false));
    expect(guest).toContain("/api/nevtreh/google?to=%2Fchat%3Ferh%3Dyear");
    expect(guest).not.toContain("төлөх</button>");
  });
  it("«Гэрээ бичүүлэх» хаалттай үед багцад амлахгүй", () => {
    const dialog = (drafting: boolean) => text(createElement(PassDialog, { box: { current: null }, plan: "week" as const, onPlan: vi.fn(), pass: null, signedIn: true, drafting, onPaid: vi.fn() }));
    expect(dialog(true)).toContain("гэрээ бичүүлэх");
    expect(dialog(false)).not.toMatch(/гэрээ бичүүлэх/i);
    expect(dialog(false)).toContain("гэрээ шалгуулах эсвэл гомдол бичүүлэх");
  });
});
