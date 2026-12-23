import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "@/app/api/gomdol/route";
import { POST as reupload } from "@/app/api/gomdol/[token]/reupload/route";
import { getDeps } from "@/lib/geree/deps";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { PROCEDURE_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";

const jpeg = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 100, 0, 100, 3, 0, 0, 0, 0xff, 0xd9]);
const g = globalThis as unknown as { __gereeDeps?: unknown; __gereeFakeWire?: unknown; __gomdolDeps?: unknown };

const input = {
  v: 2,
  type: "rental",
  door: "signed",
  party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
  answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
  evidence: [],
  demands: [{ id: "refund", amount: 800000 }],
};

function formReq(o: { body?: unknown; files?: number; consent?: boolean; ip?: string; url?: string } = {}) {
  const f = new FormData();
  f.append("input", JSON.stringify(o.body ?? input));
  if (o.consent !== false) f.append("consent", "1");
  for (let i = 0; i < (o.files ?? 1); i++) f.append("files", new File([jpeg()], `p${i}.jpg`, { type: "image/jpeg" }));
  return new Request(o.url ?? "https://ochirservice.com/api/gomdol", { method: "POST", body: f, headers: { "x-forwarded-for": o.ip ?? "1.1.1.1" } });
}

async function seedLibrary() {
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of [...gomdolRequiredIds("signed"), ...PROCEDURE_ARTICLES]) {
    const [code, number] = id.split("-") as [LawCode, string];
    const text = "Туршилтын хуулийн заалтын текст энд байна.";
    byLaw.set(code, [...(byLaw.get(code) ?? []), { id, lawCode: code, number, title: "t", paragraphs: [{ num: `${number}.1`, text, notes: [] }], text, sourceUrl: "u" }]);
  }
  for (const [code, arts] of byLaw) await getDeps().store.replaceLaw(code, { title: code, url: "u", syncedAt: new Date() }, arts);
}

const ENV = { GEREE_DEV_FAKES: "1", GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake", GOMDOL_ENABLED: "1", MARGAAN_ENABLED: "1" };
beforeEach(() => {
  Object.assign(process.env, ENV);
  g.__gereeDeps = undefined;
  g.__gereeFakeWire = undefined;
  g.__gomdolDeps = undefined;
});
afterEach(() => {
  for (const k of Object.keys(ENV)) delete process.env[k];
});

describe("POST /api/gomdol — «Гэрээ хийсэн» (multipart)", () => {
  it("201, 25 000₮, cookie; гэрээний файл хадгалагдсан", async () => {
    await seedLibrary();
    const r = await create(formReq({ files: 2 }));
    expect(r.status).toBe(201);
    const { id, token, priceMnt } = (await r.json()) as { id: string; token: string; priceMnt: number };
    expect(priceMnt).toBe(25000);
    expect(r.headers.get("set-cookie")).toContain(`gomdol_${id}=${token}`);
    const c = (await getGomdolDeps().store.getById(id))!;
    expect(c).toMatchObject({ door: "signed", pageCount: 2, status: "AWAITING_PAYMENT" });
    expect(await getGomdolDeps().store.files(id)).toHaveLength(2);
  });

  it("MARGAAN_ENABLED-гүй → 503; зөвшөөрөлгүй, файлгүй, door none → 400", async () => {
    await seedLibrary();
    process.env.MARGAAN_ENABLED = "0";
    expect((await create(formReq())).status).toBe(503);
    process.env.MARGAAN_ENABLED = "1";
    g.__gomdolDeps = undefined;
    expect((await create(formReq({ consent: false, ip: "2.2.2.2" }))).status).toBe(400);
    expect((await create(formReq({ files: 0, ip: "3.3.3.3" }))).status).toBe(400);
    expect((await create(formReq({ body: { ...input, door: "none" }, ip: "4.4.4.4" }))).status).toBe(400);
  });

  it("JSON-оор «signed» илгээвэл 400 (гэрээгүйгээр болохгүй)", async () => {
    await seedLibrary();
    const r = await create(
      new Request("https://ochirservice.com/api/gomdol", { method: "POST", body: JSON.stringify({ ...input, consent: true }), headers: { "content-type": "application/json", "x-forwarded-for": "5.5.5.5" } }),
    );
    expect(r.status).toBe(400);
  });

  it("reupload: NEEDS_REUPLOAD биш бол 409, буруу token 404", async () => {
    await seedLibrary();
    const r = await create(formReq({ ip: "6.6.6.6" }));
    const { token } = (await r.json()) as { token: string };
    const url = `https://ochirservice.com/api/gomdol/${token}/reupload`;
    expect((await reupload(formReq({ url }), { params: Promise.resolve({ token }) })).status).toBe(409);
    expect((await reupload(formReq({ url }), { params: Promise.resolve({ token: "x".repeat(43) }) })).status).toBe(404);
  });
});
