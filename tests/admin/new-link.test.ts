import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newLink } from "@/app/admin/order-actions";
import { OrderActions } from "@/app/admin/OrderActions";
import { GET as gereeView } from "@/app/api/geree/[token]/route";
import { POST as gereePay } from "@/app/api/geree/[token]/pay/route";
import { GET as gomdolView } from "@/app/api/gomdol/[token]/route";
import { linkWorks } from "@/components/link-works";
import { LinkNotFound, LostLink } from "@/components/LostLink";
import { ADMIN_COOKIE, sessionValue } from "@/lib/auth";
import { getDeps } from "@/lib/geree/deps";
import type { PrismaClient } from "@prisma/client";
import { prismaStore } from "@/lib/geree/store-prisma";
import { hashToken, newToken } from "@/lib/geree/token";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { prismaGomdolStore } from "@/lib/gomdol/store-prisma";

/** Төлсөн хүн линкээ алдвал админ шинийг гаргана, хуучин нь хаагдана (2026-12-25) */
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined) }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
  unstable_rethrow: () => undefined,
}));

const g = globalThis as unknown as { __gereeDeps?: unknown; __gereeFakeWire?: unknown; __gomdolDeps?: unknown };
type Svc = "geree" | "gomdol";
const ID = "zahialga-0001";
const OTHER = "zahialga-0002";

async function seed(svc: Svc, id: string, patch: { status: "DONE" | "AWAITING_PAYMENT" | "DELETED"; paidAt: Date | null; refundedAt?: Date }, door: "none" | "signed" = "none") {
  const token = newToken();
  const base = { id, tokenHash: hashToken(token), type: "rental" as const, priceMnt: 15000 };
  if (svc === "geree") {
    const { store } = getDeps();
    await store.createCheck({ ...base, pageCount: 1, files: [] });
    await store.update(id, patch);
  } else {
    const { store } = getGomdolDeps();
    await store.create({ ...base, input: null, door });
    await store.update(id, patch);
  }
  return token;
}
const record = (svc: Svc, id = ID) => (svc === "geree" ? getDeps() : getGomdolDeps()).store.getById(id);
const issue = (svc: Svc, id = ID) => {
  const f = new FormData();
  f.set("svc", svc);
  f.set("id", id);
  return newLink(f);
};
const open = (svc: Svc, token: string) => (svc === "geree" ? gereeView : gomdolView)(new Request("https://x/"), { params: Promise.resolve({ token }) });
const PAID = { status: "DONE", paidAt: new Date("2026-12-25T02:00:00Z") } as const;

beforeEach(() => {
  for (const [k, v] of Object.entries({ GEREE_DEV_FAKES: "1", GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake", ADMIN_PASSWORD: "zuv-nuuts-ug" })) vi.stubEnv(k, v);
  g.__gereeDeps = g.__gereeFakeWire = g.__gomdolDeps = undefined;
  jar.clear();
  jar.set(ADMIN_COOKIE, sessionValue()!);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each([
  ["гэрээ шалгах", "geree", "none"],
  ["гомдол", "gomdol", "none"],
  ["маргаан (гэрээ хийсэн)", "gomdol", "signed"],
] as const)("шинэ линк: %s", (_name, svc, door) => {
  it("шинэ линк яг тэр захиалгыг нээнэ, хуучин нь хаагдана, бусдынх хэвээр", async () => {
    const [old, other] = [await seed(svc, ID, PAID, door), await seed(svc, OTHER, PAID, door)];
    const url = (await issue(svc))!;
    expect(url).toMatch(new RegExp(`^https://ochirservice\\.com/${svc}/[A-Za-z0-9_-]{43}$`));
    const token = url.split("/").pop()!;
    expect(token).not.toBe(old);
    const r = await open(svc, token);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ id: ID, status: "DONE" });
    expect((await open(svc, old)).status).toBe(404);
    expect((await open(svc, other)).status).toBe(200);
  });

  it("санд зөвхөн hash үлдэнэ, log-д юу ч бичихгүй; дахин гаргавал өмнөх шинэ линк хаагдана", async () => {
    await seed(svc, ID, PAID, door);
    const logs = (["log", "info", "warn", "error"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => undefined));
    const first = (await issue(svc))!.split("/").pop()!;
    const rec = await record(svc);
    expect(rec!.tokenHash).toBe(hashToken(first));
    expect(JSON.stringify(rec)).not.toContain(first);
    const second = (await issue(svc))!.split("/").pop()!;
    expect((await open(svc, first)).status).toBe(404);
    expect((await open(svc, second)).status).toBe(200);
    for (const l of logs) expect(l).not.toHaveBeenCalled();
  });

  it("төлөөгүй, буцаасан, устгасан, байхгүй захиалгад гарахгүй, хуучин линк хэвээр", async () => {
    for (const patch of [{ status: "AWAITING_PAYMENT", paidAt: null }, { ...PAID, refundedAt: new Date() }, { ...PAID, status: "DELETED" }] as const) {
      g.__gereeDeps = g.__gomdolDeps = undefined;
      const old = await seed(svc, ID, patch, door);
      expect(await issue(svc), patch.status).toBeNull();
      expect((await record(svc))!.tokenHash).toBe(hashToken(old));
    }
    expect(await issue(svc, "baihgui-dugaar")).toBeNull();
    expect(await issue(svc, "../x")).toBeNull();
  });

  it("нэвтрээгүй, хуурамч cookie-тэй хүнд татгалзана, линк өөрчлөгдөхгүй", async () => {
    const old = await seed(svc, ID, PAID, door);
    for (const cookie of [null, "huuramch"]) {
      jar.clear();
      if (cookie) jar.set(ADMIN_COOKIE, cookie);
      await expect(issue(svc)).rejects.toThrow("REDIRECT /admin");
    }
    expect((await record(svc))!.tokenHash).toBe(hashToken(old));
  });

  it("санд ч өөрөө шалгана: зэрэг солигдсон, төлөөгүй бол бичихгүй", async () => {
    const old = await seed(svc, ID, PAID, door);
    await seed(svc, OTHER, { status: "AWAITING_PAYMENT", paidAt: null }, door);
    const { store } = svc === "geree" ? getDeps() : getGomdolDeps();
    expect(await store.swapToken(ID, "huuchin-bish", "x")).toBe(false);
    expect(await store.swapToken(OTHER, (await record(svc, OTHER))!.tokenHash, "x")).toBe(false);
    expect((await record(svc))!.tokenHash).toBe(hashToken(old));
  });
});

it("Postgres-ийн хувилбар ижил нөхцөлтэй, нэг үйлдлээр солино", async () => {
  const calls: unknown[] = [];
  const updateMany = async (q: unknown) => (calls.push(q), { count: calls.length === 1 ? 1 : 0 });
  const prisma = { contractCheck: { updateMany }, complaint: { updateMany } } as unknown as PrismaClient;
  expect(await prismaStore(prisma).swapToken(ID, "a", "b")).toBe(true);
  expect(await prismaGomdolStore(async () => prisma).swapToken(ID, "a", "b")).toBe(false);
  const q = { where: { id: ID, tokenHash: "a", paidAt: { not: null }, refundedAt: null, status: { not: "DELETED" } }, data: { tokenHash: "b" } };
  expect(calls).toEqual([q, q]);
});

it("хаагдсан линкээр төлбөр эхлүүлэхгүй", async () => {
  const old = await seed("geree", ID, PAID);
  await issue("geree");
  expect((await gereePay(new Request("https://x/", { method: "POST" }), { params: Promise.resolve({ token: old }) })).status).toBe(404);
});

describe("админы товч", () => {
  const row = { id: ID, status: "DONE", priceMnt: 15000, paidAt: PAID.paidAt as Date | null, deliveredAt: PAID.paidAt as Date | null, refundedAt: null as Date | null, error: null, test: false };
  const html = (o: Partial<typeof row>) => renderToStaticMarkup(createElement(OrderActions, { svc: "geree", row: { ...row, ...o } }));

  it("төлсөн захиалгад: асууж баталгаажуулна, хуучин линк хаагдахыг хэлнэ, баримт шалгахыг сануулна", () => {
    const h = html({});
    expect(h).toContain("Шинэ линк");
    expect(h).toContain("хуучин линк тэр дороо хаагдана");
    expect(h).toContain("Төлсөн хүн мөн эсэхийг баримтаар нь шалгаарай");
  });

  it("төлөөгүй, буцаасан, устсан захиалгад харагдахгүй", () => {
    for (const o of [{ paidAt: null, deliveredAt: null, status: "AWAITING_PAYMENT" }, { refundedAt: new Date() }, { status: "DELETED" }]) expect(html(o)).not.toContain("Шинэ линк");
  });
});

describe("линкээ алдсан хүнд", () => {
  const lost = (o: Parameters<typeof LostLink>[0]) => renderToStaticMarkup(createElement(LostLink, o));
  const ways = (h: string) => {
    expect(h).toContain('href="tel:+97666066688"');
    expect(h).toContain("6606-6688");
    expect(h).toContain('href="https://m.me/100081803454757"');
    expect(h).toMatch(/href="\/minii-bichig"[^>]*>Миний бичгүүд/);
  };

  it("захиалгын дугаар, утас, Messenger, «Миний бичгүүд»", () => {
    for (const paid of [true, false]) {
      const h = lost({ orderNo: "OS-7K3F9Q", paid });
      expect(h).toContain("OS-7K3F9Q");
      ways(h);
    }
    expect(lost({ orderNo: "OS-7K3F9Q", paid: false })).not.toContain("Төлбөр тань орсон");
  });

  it("солигдсон линк дээр эелдэг тайлбар; дугаар мэдэхгүй бол төлсөн цаг, дүнгээ хэлнэ", () => {
    const h = renderToStaticMarkup(createElement(LinkNotFound));
    expect(h).toContain("хуучин нь хаагдсан");
    expect(h).toContain("төлсөн цаг, дүнгээ");
    ways(h);
  });

  it("хадгалсан линкийг зөвхөн 404 үед хаагдсан гэж үзнэ", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }));
    expect(await linkWorks("/api/geree/x")).toBe(false);
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    expect(await linkWorks("/api/geree/x")).toBe(true);
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    expect(await linkWorks("/api/geree/x")).toBe(true);
  });
});
