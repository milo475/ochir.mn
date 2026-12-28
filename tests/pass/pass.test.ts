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
import { PLANS, YEAR_SAVES } from "@/lib/pass/plans";
import { acceptPayment, cleanup, hasPass, markRefunded, orderPass, sweep, takePass, undoRefund, viewPass, type PassDeps } from "@/lib/pass/service";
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

describe("AI чатын эрх: үнэ", () => {
  it("эзний тогтоосон үнэ, бодит хэмнэлт", () => {
    expect([PLANS.week.priceMnt, PLANS.month.priceMnt, PLANS.year.priceMnt]).toEqual([49_000, 99_000, 300_000]);
    expect(YEAR_SAVES).toBe(888_000);
  });
  it("нэвтрэлт хаалттай, эсвэл CHAT_PASS=0 бол зарахгүй", () => {
    const env = { GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" };
    expect(passOpen(env)).toBe(true);
    expect(passOpen({})).toBe(false);
    expect(passOpen({ ...env, CHAT_PASS: "0" })).toBe(false);
  });
});

describe("AI чатын эрх: төлбөр", () => {
  it("төлөхөөс өмнө эрхгүй; төлсний дараа хугацаа, тоо, эзэнд мэдэгдэл", async () => {
    const s = setup();
    const id = s.pi(await orderPass(s.d, ME, "week"));
    expect(await hasPass(s.store, ME, s.d.now())).toBe(false);
    expect(await viewPass(s.d, ME)).toMatchObject({ active: null, pending: true });
    s.wire.pay(id);
    expect(await viewPass(s.d, ME)).toMatchObject({ active: null, pending: true }); // хуудас ачаалахад Wire-аас асуухгүй
    expect(await viewPass(s.d, ME, true)).toMatchObject({ pending: false, active: { plan: "week", left: 50, quota: 50, renewsAt: null, endsAt: new Date(s.clock.at + 7 * DAY).toISOString() } });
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
    expect(await viewPass(s.d, ME)).toMatchObject({ onSale: false, active: { plan: "month" } });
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

describe("AI чатын эрх: асуултын тоо", () => {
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
  it("жилийн эрх: 30 хоног бүр шинэчлэгдэнэ, 12 үе, сүүлийн үе нэмэлт тоо өгөхгүй", async () => {
    const s = setup();
    const start = s.clock.at;
    await s.buy("year");
    await s.use(100);
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect((await viewPass(s.d, ME)).active).toMatchObject({ left: 0, renewsAt: new Date(start + 30 * DAY).toISOString() });
    s.clock.at = start + 30 * DAY;
    expect((await viewPass(s.d, ME)).active).toMatchObject({ left: 100 });
    expect((await takePass(s.store, ME, s.d.now()))!.left).toBe(99);
    s.clock.at = start + 335 * DAY;
    await s.use(100);
    s.clock.at = start + 364 * DAY;
    expect(await takePass(s.store, ME, s.d.now())).toBeNull();
    expect((await viewPass(s.d, ME)).active!.renewsAt).toBeNull();
    s.clock.at = start + 365 * DAY;
    expect((await viewPass(s.d, ME)).active).toBeNull();
  });
  it("эрхтэй байхад сунгавал дараа нь залгана; тоо нь дууссан бол шууд эхэлнэ", async () => {
    const s = setup();
    const start = s.clock.at;
    await s.buy("week");
    s.clock.at += DAY;
    await s.buy("month");
    expect(await viewPass(s.d, ME)).toMatchObject({ active: { plan: "week" }, next: { plan: "month", startsAt: new Date(start + 7 * DAY).toISOString(), endsAt: new Date(start + 37 * DAY).toISOString() } });
    s.clock.at = start + 7 * DAY;
    expect(await viewPass(s.d, ME)).toMatchObject({ active: { plan: "month", left: 100 }, next: null });
    const t = setup();
    await t.buy("week");
    await t.use(50);
    t.clock.at += DAY;
    await t.buy("month");
    expect(await viewPass(t.d, ME)).toMatchObject({ active: { plan: "month", left: 100 }, next: null });
  });
});

it("буцаасан эрх тэр дороо зогсож, орлогоос хасагдана; болиход сэргэнэ", async () => {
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
  const none = { onSale: true, active: null, next: null, pending: false };
  it("зүүн доод хэсэг: гурван үнэ, хэмнэлт; зарж байгаагүй үнээс хямдарсан гэж бичихгүй", () => {
    const t = text(createElement(PassCard, { pass: null, onSale: true, free: 3, onPick: vi.fn() }));
    for (const x of ["7 хоног", "1 сар", "1 жил", tg(49_000), tg(99_000), tg(300_000), tg(888_000)]) expect(t).toContain(x);
    expect(t).not.toContain(tg(500_000));
    expect(text(createElement(PassCard, { pass: none, onSale: false, free: 3, onPick: vi.fn() }))).toBe("");
  });
  it("эрхтэй хүнд үлдэгдэл, дугаар", () => {
    const pass = { ...none, active: { orderNo: "OS-ABC234", plan: "month" as const, left: 87, quota: 100, endsAt: "2027-01-27T04:00:00Z", renewsAt: null } };
    const t = text(createElement(PassCard, { pass, onSale: true, free: 3, onPick: vi.fn() }));
    for (const x of ["87", "OS-ABC234", "Эрхээ сунгах"]) expect(t).toContain(x);
    expect(t).not.toContain(tg(49_000));
  });
  it("төлөхөөс өмнө: сунгагдахгүй, буцаалт, нөхцөл; нэвтрээгүй бол эхлээд нэвтэрнэ", () => {
    const html = (signedIn: boolean) => createElement(PassDialog, { box: { current: null }, plan: "year" as const, onPlan: vi.fn(), pass: null, signedIn, onPaid: vi.fn() });
    const t = text(html(true));
    for (const x of ["автоматаар сунгагдахгүй", "7 хоногийн дотор төлбөрийг бүтэн буцаана", `${tg(300_000)} төлөх`]) expect(t).toContain(x);
    expect(renderToStaticMarkup(html(true))).toContain('href="/terms#erh"');
    const guest = renderToStaticMarkup(html(false));
    expect(guest).toContain("/api/nevtreh/google?to=%2Fchat%3Ferh%3Dyear");
    expect(guest).not.toContain("төлөх</button>");
  });
});
