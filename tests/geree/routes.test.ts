import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "@/app/api/geree/route";
import { DELETE as del, GET as view } from "@/app/api/geree/[token]/route";
import { POST as pay } from "@/app/api/geree/[token]/pay/route";
import { getDeps } from "@/lib/geree/deps";
import { requiredArticleIds } from "@/lib/geree/laws/selection";
import type { LawArticleData, LawCode } from "@/lib/geree/types";

const jpeg = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 100, 0, 100, 3, 0, 0, 0, 0xff, 0xd9]);
const g = globalThis as unknown as { __gereeDeps?: unknown; __gereeFakeWire?: unknown };

function createReq(o: { consent?: boolean; type?: string; ip?: string } = {}) {
  const f = new FormData();
  f.append("type", o.type ?? "rental");
  if (o.consent !== false) f.append("consent", "1");
  f.append("files", new File([jpeg()], "a.jpg", { type: "image/jpeg" }));
  return new Request("https://ochirservice.com/api/geree", { method: "POST", body: f, headers: { "x-forwarded-for": o.ip ?? "1.1.1.1" } });
}
const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

async function seedLibrary() {
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of requiredArticleIds()) {
    const [code, number] = id.split("-") as [LawCode, string];
    byLaw.set(code, [...(byLaw.get(code) ?? []), { id, lawCode: code, number, title: "t", paragraphs: [{ num: `${number}.1`, text: "x", notes: [] }], text: "x", sourceUrl: "u" }]);
  }
  for (const [code, arts] of byLaw) await getDeps().store.replaceLaw(code, { title: code, url: "u", syncedAt: new Date() }, arts);
}

const ENV = { GEREE_DEV_FAKES: "1", GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake" };
beforeEach(() => {
  Object.assign(process.env, ENV);
  g.__gereeDeps = undefined;
  g.__gereeFakeWire = undefined;
});
afterEach(() => {
  for (const k of Object.keys(ENV)) delete process.env[k];
});

describe("POST /api/geree", () => {
  it("хуулийн сан бэлэн биш → 503 «Түр хаалттай»", async () => {
    const r = await create(createReq());
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: "Түр хаалттай" });
  });

  it("зөвшөөрөлгүй → 400; буруу төрөл → 400", async () => {
    await seedLibrary();
    expect((await create(createReq({ consent: false }))).status).toBe(400);
    expect((await create(createReq({ type: "house", ip: "2.2.2.2" }))).status).toBe(400);
  });

  it("201 {id, token} + HttpOnly cookie; GET харагдац; pay → url; DELETE", async () => {
    await seedLibrary();
    const r = await create(createReq({ ip: "3.3.3.3" }));
    expect(r.status).toBe(201);
    const { id, token, priceMnt, pageCount } = (await r.json()) as { id: string; token: string; priceMnt: number; pageCount: number };
    expect({ priceMnt, pageCount }).toEqual({ priceMnt: 15000, pageCount: 1 });
    const cookie = r.headers.get("set-cookie")!;
    expect(cookie).toContain(`geree_${id}=${token}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/geree/);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const v = await view(new Request("https://x/"), ctx(token));
    expect(v.status).toBe(200);
    expect(v.headers.get("cache-control")).toContain("no-store");
    expect(await v.json()).toMatchObject({ id, status: "AWAITING_PAYMENT", pageCount: 1 });
    const p = await pay(new Request("https://x/", { method: "POST" }), ctx(token));
    expect(((await p.json()) as { url: string }).url).toMatch(/^\/geree\/dev-pay\?pi=/);
    expect((await del(new Request("https://x/", { method: "DELETE" }), ctx(token))).status).toBe(204);
    expect(((await (await view(new Request("https://x/"), ctx(token))).json()) as { status: string }).status).toBe("DELETED");
  });

  it("IP-ээс цагт 10-аас олон → 429", async () => {
    await seedLibrary();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await create(createReq({ ip: "9.9.9.9" }))).status);
    expect(codes.slice(0, 10).every((c) => c === 201)).toBe(true);
    expect(codes[10]).toBe(429);
  });
});

describe("GET /api/geree/[token]", () => {
  it("үл мэдэгдэх token → 404", async () => {
    expect((await view(new Request("https://x/"), ctx("a".repeat(43)))).status).toBe(404);
    expect((await pay(new Request("https://x/", { method: "POST" }), ctx("a".repeat(43)))).status).toBe(404);
  });
});
