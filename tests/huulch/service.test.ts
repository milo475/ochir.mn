import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LawyerReviewView } from "@/components/huulch/LawyerReview";
import { dateTimeMn } from "@/lib/geree/date";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import { tg } from "@/data/prices";
import { attention } from "@/lib/admin/attention";
import { moneyReport } from "@/lib/admin/money";
import { lawyerConfig, lawyerPassword } from "@/lib/huulch/config";
import type { LawyerDoc } from "@/lib/huulch/docs";
import { DOC_DELETED, acceptPayment, answerReview, cleanup, markRefunded, orderReview, sweep, undoRefund, viewReview, wipeReview, type ReviewDeps } from "@/lib/huulch/service";
import { memoryReviewStore } from "@/lib/huulch/store-memory";

const ENV = { LAWYER_ENABLED: "1", LAWYER_NAME: "Туршилтын хуульч", LAWYER_PRICE_MNT: "50000", LAWYER_HOURS: "24", LAWYER_PASSWORD: "urt-nuuts-ug-1" };
const DAY = 86_400_000;

function setup() {
  const clock = { at: Date.parse("2026-12-28T04:00:00Z") };
  const pis = new Map<string, WirePaymentIntent>();
  const urls: string[] = [];
  const owner: string[] = [];
  const lawyer: string[] = [];
  const docs = { here: true };
  const wire: WirePort = {
    async createPaymentIntent(x) {
      const pi = { id: `pi_${pis.size + 1}`, amount: x.amount, currency: "MNT", status: "requires_payment", metadata: x.metadata, expiresAt: null };
      pis.set(pi.id, pi);
      return pi;
    },
    async createCheckoutSession(x) {
      urls.push(x.successUrl, x.cancelUrl);
      return { id: "cs", url: `https://pay.test/${x.paymentIntentId}` };
    },
    retrievePaymentIntent: async (id) => ({ ...pis.get(id)! }),
  };
  const now = () => new Date(clock.at);
  const d: ReviewDeps = {
    store: memoryReviewStore(now),
    doc: async () => (docs.here ? ({} as LawyerDoc) : null),
    gone: async () => !docs.here,
    wire,
    now,
    notify: async (t) => void owner.push(t),
    notifyLawyer: async (t) => void lawyer.push(t),
    siteUrl: "https://ochirservice.com",
    config: lawyerConfig(ENV),
  };
  const deleteAt = () => new Date(clock.at + 20 * DAY).toISOString();
  const order = (over = {}) => orderReview(d, { kind: "geree", refId: "chk1", deleteAt: deleteAt(), question: "Энэ заалтыг яах вэ?", phone: "99112233", ...over });
  const view = () => viewReview(d, "geree", "chk1", deleteAt());
  const pay = (id = "pi_1") => (pis.get(id)!.status = "succeeded");
  const row = async () => (await d.store.getByRef("geree", "chk1"))!;
  return { d, clock, pis, urls, owner, lawyer, docs, order, view, pay, row };
}

it("огноо, цаг Улаанбаатарынхаар, 24 цагаар", () => {
  expect(dateTimeMn("2026-12-28T16:05:00Z")).toBe("2026.12.29 00:05");
});

describe("хуульчийн хяналт: тохиргоо", () => {
  it("анхдагч хаалттай; нэр, үнэ, цаг, нууц үгийн аль нэг дутуу бол нээгдэхгүй", () => {
    expect(lawyerConfig({})).toMatchObject({ open: false, launched: false });
    expect(lawyerConfig(ENV).open).toBe(true);
    for (const k of ["LAWYER_NAME", "LAWYER_PRICE_MNT", "LAWYER_HOURS", "LAWYER_PASSWORD"]) expect(lawyerConfig({ ...ENV, [k]: "" })).toMatchObject({ open: false, missing: [k] });
    expect(lawyerConfig({ ...ENV, LAWYER_ENABLED: "0" })).toMatchObject({ open: false, launched: true });
  });
  it("богино эсвэл админыхтай ижил нууц үг хүчингүй", () => {
    expect(lawyerPassword({ LAWYER_PASSWORD: "bogino" })).toBeNull();
    expect(lawyerPassword({ LAWYER_PASSWORD: "urt-nuuts-ug-1", ADMIN_PASSWORD: "urt-nuuts-ug-1" })).toBeNull();
  });
});

describe("хуульчийн хяналт: захиалга", () => {
  it("захиалах → төлөх → хариулах; Wire-д нууц линк, асуулт, утас явахгүй, мэдэгдэлд ч", async () => {
    const s = setup();
    expect((await s.order()).url).toBe("https://pay.test/pi_1");
    expect(s.urls).toEqual(["https://ochirservice.com/geree/r/chk1?paid=1", "https://ochirservice.com/geree/r/chk1"]);
    expect(JSON.stringify([...s.pis.values()])).not.toMatch(/99112233|заалтыг/);
    s.pay();
    const v = await s.view();
    expect(v).toMatchObject({ open: false, review: { status: "PAID", answer: null } });
    expect(Date.parse(v.review!.dueAt!) - s.clock.at).toBe(DAY);
    expect([s.owner.length, s.lawyer.length]).toEqual([1, 1]);
    expect([...s.owner, ...s.lawyer].join()).not.toMatch(/99112233|заалтыг/);
    const id = (await s.row()).id;
    expect(await answerReview(s.d, id, "богино")).toBe(false);
    expect(await answerReview(s.d, id, "Энэ заалтыг хасуулах нь зөв. Учир нь хэмжээ нь өндөр.")).toBe(true);
    expect(await answerReview(s.d, id, "Засвар: энэ заалтыг бууруулахыг шаардаарай.")).toBe(true);
    expect((await s.view()).review).toMatchObject({ status: "ANSWERED", answer: "Засвар: энэ заалтыг бууруулахыг шаардаарай." });
    expect(s.owner).toHaveLength(2);
    expect(await markRefunded(s.d, id)).toBe(false);
    await expect(s.order()).rejects.toThrow("bad_state");
  });
  it("төлөөгүй бол нэг л нэхэмжлэл, асуулт нь шинэчлэгдэнэ; зэрэг дарсан ч нэг захиалга", async () => {
    const s = setup();
    await Promise.allSettled([s.order(), s.order()]);
    await s.order({ question: "Шинэ асуулт байна" });
    expect((await s.view()).review!.question).toBe("Шинэ асуулт байна");
    expect(await s.d.store.listWithContent(10)).toHaveLength(1);
  });
  it("хаалттай, бичиг нь бэлэн биш, устахад 7 хоног хүрэхгүй бол захиалга авахгүй", async () => {
    const s = setup();
    await expect(s.order({ deleteAt: null })).rejects.toThrow("closed");
    await expect(s.order({ deleteAt: new Date(s.clock.at + 6 * DAY).toISOString() })).rejects.toThrow("closed");
    s.docs.here = false;
    await expect(s.order()).rejects.toThrow("closed");
    s.docs.here = true;
    s.d.config = lawyerConfig({ ...ENV, LAWYER_ENABLED: "0" });
    await expect(s.order()).rejects.toThrow("closed");
    expect((await s.view()).open).toBe(false);
  });
  it("үнэ өөрчлөгдсөн ч үүссэн нэхэмжлэлийн дүнгээр төлнө; дүн таарахгүй бол эзэн шийднэ", async () => {
    const s = setup();
    await s.order();
    s.d.config = { ...s.d.config, priceMnt: 70000 };
    await s.order();
    expect((await s.view()).priceMnt).toBe(50000);
    s.pis.get("pi_1")!.amount = 100;
    s.pay();
    s.clock.at += 60_000;
    expect((await s.view()).review!.status).toBe("AWAITING_PAYMENT");
    expect(s.owner.at(-1)).toContain("таарахгүй");
    expect(await acceptPayment(s.d, (await s.row()).id)).toBe(true);
  });
  it("хуудсаа хаасан ч төлбөрийг мэднэ; 24 цагийн дараа хаагдсан ч төлбөр нь тооцогдоно", async () => {
    const s = setup();
    await s.order();
    s.clock.at += 25 * 3600_000;
    await cleanup(s.d);
    expect((await s.row()).status).toBe("EXPIRED");
    s.pay();
    await sweep(s.d);
    expect(await s.row()).toMatchObject({ status: "PAID", question: "Энэ заалтыг яах вэ?" });
  });
  it("амласан цаг хэтэрвэл нэг л удаа сануулна", async () => {
    const s = setup();
    await s.order();
    s.pay();
    await s.view();
    s.clock.at += DAY + 60_000;
    await sweep(s.d);
    await sweep(s.d);
    expect(s.lawyer.filter((t) => t.startsWith("⏰"))).toHaveLength(1);
  });
});

describe("хуульчийн хяналт: устгах, буцаах", () => {
  it("бичиг устахад агуулга хамт устна; хариу аваагүй бол эзэнд хэлнэ, буцааж болно", async () => {
    const s = setup();
    await s.order();
    s.pay();
    await s.view();
    s.docs.here = false;
    await cleanup(s.d);
    const r = await s.row();
    expect(r).toMatchObject({ status: "DELETED", question: null, phone: null, answer: null, error: DOC_DELETED });
    expect(s.owner.at(-1)).toContain("устсан");
    expect(await answerReview(s.d, r.id, "Хожуу бичсэн хариулт байна энэ")).toBe(false);
    const [a] = attention([{ ...r, svc: "huulch", attempts: 0, resubmits: 0 }], s.d.now());
    expect(a!.kind).toBe("lawyer");
    expect(await markRefunded(s.d, r.id)).toBe(true);
    expect(await s.d.store.listOwed(10)).toEqual([]);
    expect(await undoRefund(s.d, r.id)).toBe(true);
  });
  it("устгасны дараа төлбөр орвол: мөнгө алга болохгүй, эзэн шийднэ", async () => {
    const s = setup();
    await s.order();
    await wipeReview(s.d, "geree", "chk1");
    s.pay();
    await sweep(s.d);
    expect(await s.row()).toMatchObject({ status: "DELETED", error: DOC_DELETED });
    expect(await s.d.store.listOwed(10)).toHaveLength(1);
    expect(s.lawyer).toEqual([]);
  });
  it("буцаасан захиалгад хариулахгүй, хуульчид харагдахгүй; орлогоос хасагдана", async () => {
    const s = setup();
    await s.order();
    s.pay();
    await s.view();
    const id = (await s.row()).id;
    await markRefunded(s.d, id);
    expect(await s.d.store.listForLawyer(10)).toEqual([]);
    expect(await answerReview(s.d, id, "Энэ бол хангалттай урт хариулт")).toBe(false);
    const paid = (await s.d.store.listPaid(new Date(0))).map((o) => ({ ...o, svc: "huulch" as const, model: "" }));
    expect(moneyReport(paid, "7", s.d.now(), 3600).services.at(-1)).toMatchObject({ svc: "huulch", refunded: 1, revenue: 0, ai: 0 });
  });
});

it("дэлгэц: хаалттай, захиалгагүй бол юу ч үгүй; нээлттэй бол нэр, үнэ, цаг, зөвшөөрөл", async () => {
  const s = setup();
  const html = async () => renderToStaticMarkup(createElement(LawyerReviewView, { v: await s.view(), api: "/x" }));
  const open = await html();
  for (const t of ["Туршилтын хуульч", tg(50000), "24 цагийн дотор", "/privacy#huulch"]) expect(open).toContain(t);
  s.d.config = lawyerConfig({});
  expect(await html()).toBe("");
  vi.restoreAllMocks();
});
