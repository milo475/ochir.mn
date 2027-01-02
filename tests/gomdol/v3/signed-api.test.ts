import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "@/app/api/gomdol/route";
import { POST as fix } from "@/app/api/gomdol/[token]/fix/route";
import { POST as reupload } from "@/app/api/gomdol/[token]/reupload/route";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { jobsIdle, viewByToken } from "@/lib/gomdol/service";
import { citedLibrary } from "../../bichuuleh/library";
import { flow } from "./sample";

/** «Гэрээ хийсэн» маргааны API: гэрээгээ хавсаргаж (multipart) үүсгэнэ */
const jpeg = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 100, 0, 100, 3, 0, 0, 0, 0xff, 0xd9]);
const g = globalThis as unknown as { __gereeDeps?: unknown; __gereeFakeWire?: unknown; __gomdolDeps?: unknown };
const input = { ...flow(), door: "signed" };
const params = (token: string) => ({ params: Promise.resolve({ token }) });

function formReq(o: { body?: unknown; files?: number; consent?: boolean; ip?: string; url?: string } = {}) {
  const f = new FormData();
  f.append("input", JSON.stringify(o.body ?? input));
  if (o.consent !== false) f.append("consent", "1");
  for (let i = 0; i < (o.files ?? 1); i++) f.append("files", new File([jpeg()], `p${i}.jpg`, { type: "image/jpeg" }));
  return new Request(o.url ?? "https://ochirservice.com/api/gomdol", { method: "POST", body: f, headers: { "x-forwarded-for": o.ip ?? "1.1.1.1" } });
}
const jsonReq = (url: string, body: unknown, ip = "9.9.9.9") => new Request(url, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-forwarded-for": ip } });
const deps = () => {
  const d = getGomdolDeps();
  d.library = citedLibrary();
  return d;
};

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
  it("201, 25 000₮, cookie; гэрээний файл хадгалагдсан, төлөх хүртэл уншихгүй", async () => {
    const d = deps();
    const r = await create(formReq({ files: 2 }));
    expect(r.status).toBe(201);
    const { id, token, priceMnt } = (await r.json()) as { id: string; token: string; priceMnt: number };
    expect(priceMnt).toBe(25000);
    expect(r.headers.get("set-cookie")).toContain(`gomdol_${id}=${token}`);
    expect(await d.store.getById(id)).toMatchObject({ door: "signed", pageCount: 2, status: "AWAITING_PAYMENT", transcript: null });
    expect(await d.store.files(id)).toHaveLength(2);
  });

  it("MARGAAN_ENABLED-гүй → 503; зөвшөөрөлгүй, файлгүй, гэрээгүй хаалганы маягт → 400", async () => {
    process.env.MARGAAN_ENABLED = "0";
    deps();
    expect((await create(formReq())).status).toBe(503);
    process.env.MARGAAN_ENABLED = "1";
    g.__gomdolDeps = undefined;
    deps();
    expect((await create(formReq({ consent: false, ip: "2.2.2.2" }))).status).toBe(400);
    expect((await create(formReq({ files: 0, ip: "3.3.3.3" }))).status).toBe(400);
    expect((await create(formReq({ body: { ...input, door: "none" }, ip: "4.4.4.4" }))).status).toBe(400);
  });

  it("хуучин нээлттэй үлдсэн хуудасны маягт → 409 (дахин ачаалуулна); гэрээгүйгээр JSON-оор илгээвэл 400", async () => {
    deps();
    const old = { v: 2, type: "rental", door: "signed", party: { name: "Б.Болд", kind: "person", district: "Баянгол" }, answers: {}, evidence: [], demands: [{ id: "refund", amount: 800000 }] };
    expect((await create(formReq({ body: old, ip: "5.5.5.5" }))).status).toBe(409);
    expect((await create(jsonReq("https://ochirservice.com/api/gomdol", { ...old, consent: true }, "5.5.5.6"))).status).toBe(409);
    const r = await create(jsonReq("https://ochirservice.com/api/gomdol", { ...input, consent: true }, "5.5.5.7"));
    expect(r.status).toBe(400);
    expect(((await r.json()) as { error: string }).error).toContain("Гэрээгээ хавсаргаж");
  });

  it("дахин оруулах: гэрээ уншигдаагүй үед л (бусад үед 409), буруу линк 404", async () => {
    deps();
    const r = await create(formReq({ ip: "6.6.6.6" }));
    const { token } = (await r.json()) as { token: string };
    const url = `https://ochirservice.com/api/gomdol/${token}/reupload`;
    expect((await reupload(formReq({ url }), params(token))).status).toBe(409);
    expect((await reupload(formReq({ url }), params("x".repeat(43)))).status).toBe(404);
  });
});

describe("POST /api/gomdol/[token]/fix — гэрээний уншилтаа засах", () => {
  it("бичиг гарсны дараа: аль тал гэдгээ хэлнэ → шинэ тайлан шууд; буруу хүсэлт 400, буруу утга 400, буруу линк 404", async () => {
    const d = deps();
    const { token, id } = (await (await create(formReq({ ip: "7.7.7.7", files: 2 }))).json()) as { token: string; id: string };
    const url = `https://ochirservice.com/api/gomdol/${token}/fix`;
    // Бичиг гараагүй үед
    expect((await fix(jsonReq(url, { act: "side", side: "b" }), params(token))).status).toBe(409);
    await d.store.update(id, { status: "PAID", paidAt: d.now() });
    await viewByToken(d, token);
    await jobsIdle();
    const ok = await fix(jsonReq(url, { act: "side", side: "b" }), params(token));
    expect(ok.status).toBe(200);
    const v = (await ok.json()) as { result: { contract: { side: string; askSide: boolean; reading: { clauses: { id: string; topic: string }[] } } } };
    expect(v.result.contract).toMatchObject({ side: "b", askSide: false });
    const penalty = v.result.contract.reading.clauses.find((c) => c.topic === "penalty")!;
    expect((await fix(jsonReq(url, { act: "clause", id: penalty.id, values: { rate: "зуун хувь" } }), params(token))).status).toBe(400);
    // Өөр төрлийн дүрмээр дахин уншуулахыг энд санал болгодоггүй
    expect((await fix(jsonReq(url, { act: "rules", key: "rental" }), params(token))).status).toBe(400);
    expect((await fix(jsonReq(url, { act: "нэг юм" }), params(token))).status).toBe(400);
    expect((await fix(jsonReq(url, { act: "side", side: "a" }), params("x".repeat(43)))).status).toBe(404);
  });
});
