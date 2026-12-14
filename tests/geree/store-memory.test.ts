import { describe, expect, it } from "vitest";
import { memoryStore } from "@/lib/geree/store-memory";
import type { LawArticleData } from "@/lib/geree/types";

const t0 = new Date("2026-12-14T00:00:00Z");
const file = (index: number) => ({ index, mime: "image/jpeg" as const, bytes: new Uint8Array([0xff, 0xd8, 0xff, index]) });
const art = (id: string, lawCode: LawArticleData["lawCode"]): LawArticleData => ({
  id,
  lawCode,
  number: id.split("-")[1]!,
  title: "Гарчиг",
  paragraphs: [{ num: `${id.split("-")[1]}.1`, text: "Текст", notes: [] }],
  text: "x",
  sourceUrl: "u",
});

async function seeded() {
  const s = memoryStore();
  await s.createCheck({ id: "c1", tokenHash: "h1", type: "rental", priceMnt: 15000, pageCount: 2, files: [file(0), file(1)] });
  return s;
}

describe("memoryStore — шалгалт", () => {
  it("үүсгээд token hash, id-аар олно; анхдагч төлөв AWAITING_PAYMENT", async () => {
    const s = await seeded();
    const c = await s.getByTokenHash("h1");
    expect(c).toMatchObject({ id: "c1", type: "rental", status: "AWAITING_PAYMENT", attempts: 0, reuploadUsed: false, test: false });
    expect((await s.getById("c1"))!.tokenHash).toBe("h1");
    expect(await s.getByTokenHash("nope")).toBeNull();
    expect((await s.files("c1")).map((f) => f.index)).toEqual([0, 1]);
  });

  it("claim нэг л удаа амжилттай; lease дуусмагц дахин, attempts нэмэгдэнэ", async () => {
    const s = await seeded();
    await s.update("c1", { status: "PAID" });
    const a = await s.claim("c1", ["PAID"], "READING", 60_000, t0);
    expect(a).toMatchObject({ status: "READING", attempts: 1 });
    expect(await s.claim("c1", ["PAID", "READING"], "READING", 60_000, t0)).toBeNull();
    const later = new Date(t0.getTime() + 61_000);
    const b = await s.claim("c1", ["READING"], "READING", 60_000, later);
    expect(b).toMatchObject({ status: "READING", attempts: 2 });
    expect(await s.claim("c1", ["PAID"], "READING", 60_000, new Date(t0.getTime() + 999_999))).toBeNull();
  });

  it("deleteFiles, replaceFiles", async () => {
    const s = await seeded();
    await s.deleteFiles("c1");
    expect(await s.files("c1")).toEqual([]);
    await s.replaceFiles("c1", [file(0)]);
    expect(await s.files("c1")).toHaveLength(1);
  });

  it("update нь гаднаас өөрчлөхөд хамгаалагдсан (хуулбар буцаана)", async () => {
    const s = await seeded();
    const c = (await s.getById("c1"))!;
    c.status = "DONE";
    expect((await s.getById("c1"))!.status).toBe("AWAITING_PAYMENT");
  });

  it("цэвэрлэгээний жагсаалт", async () => {
    const s = await seeded();
    expect(await s.listUnpaidOlderThan(new Date(Date.now() + 1000))).toHaveLength(1);
    expect(await s.listUnpaidOlderThan(new Date(Date.now() - 60_000))).toHaveLength(0);
    await s.update("c1", { status: "DONE", doneAt: t0 });
    expect(await s.listDoneOlderThan(new Date(t0.getTime() + 1))).toHaveLength(1);
    expect(await s.listUnpaidOlderThan(new Date(Date.now() + 1000))).toHaveLength(0);
  });
});

describe("memoryStore — хуулийн сан", () => {
  it("replaceLaw зөвхөн тухайн хуулийн зүйлүүдийг солино", async () => {
    const s = memoryStore();
    const at = new Date("2026-12-14T01:00:00Z");
    await s.replaceLaw("IH", { title: "Иргэний хууль", url: "u1", syncedAt: at }, [art("IH-1", "IH"), art("IH-232", "IH")]);
    await s.replaceLaw("HT", { title: "Хөдөлмөр", url: "u2", syncedAt: at }, [art("HT-47", "HT")]);
    await s.replaceLaw("IH", { title: "Иргэний хууль", url: "u1", syncedAt: at }, [art("IH-232", "IH")]);
    expect((await s.articles(["IH-1", "IH-232", "HT-47", "X-1"])).map((a) => a.id).sort()).toEqual(["HT-47", "IH-232"]);
    const src = await s.lawSources();
    expect(src.find((x) => x.code === "IH")).toMatchObject({ articleCount: 1, error: null });
  });

  it("recordLawError алдааг тэмдэглэнэ, зүйлүүдийг хөндөхгүй", async () => {
    const s = memoryStore();
    const at = new Date("2026-12-14T01:00:00Z");
    await s.replaceLaw("IH", { title: "Иргэний хууль", url: "u1", syncedAt: at }, [art("IH-232", "IH")]);
    await s.recordLawError("IH", "хэт цөөн зүйл", at);
    expect((await s.lawSources()).find((x) => x.code === "IH")).toMatchObject({ articleCount: 1, error: "хэт цөөн зүйл" });
    expect(await s.articles(["IH-232"])).toHaveLength(1);
  });
});

describe("memoryStore — updateIf, цаг", () => {
  it("updateIf зөвхөн төлөв таарвал өөрчилнө (атом)", async () => {
    const s = await seeded();
    expect(await s.updateIf("c1", ["PAID"], { status: "READING" })).toBeNull();
    const r = await s.updateIf("c1", ["AWAITING_PAYMENT", "EXPIRED"], { status: "PAID", paidAt: t0 });
    expect(r).toMatchObject({ status: "PAID", paidAt: t0 });
    expect(await s.updateIf("c1", ["AWAITING_PAYMENT"], { status: "EXPIRED" })).toBeNull();
    expect(await s.updateIf("nope", ["PAID"], { status: "DONE" })).toBeNull();
  });

  it("createdAt нь өгсөн цагаар; listDoneOlderThan нь FAILED-ийг ч буцаана", async () => {
    let now = t0;
    const s = memoryStore(() => now);
    await s.createCheck({ id: "a", tokenHash: "ha", type: "loan", priceMnt: 1, pageCount: 1, files: [] });
    expect((await s.getById("a"))!.createdAt).toEqual(t0);
    now = new Date(t0.getTime() + 1000);
    await s.update("a", { status: "FAILED", doneAt: t0 });
    expect((await s.getById("a"))!.updatedAt).toEqual(now);
    expect((await s.listDoneOlderThan(new Date(t0.getTime() + 1))).map((c) => c.id)).toEqual(["a"]);
  });
});
