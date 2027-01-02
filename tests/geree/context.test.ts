import { describe, expect, it } from "vitest";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import type { CheckReport } from "@/lib/geree/check/types";
import { gereeConfig } from "@/lib/geree/config";
import { CONTRACT_SIDES, checkContextZ, isEmptyContext } from "@/lib/geree/context";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { createCheck, jobsIdle, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import { CONTRACT_TYPES } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { citedLibrary } from "../bichuuleh/library";

function setup() {
  const now = new Date("2026-12-16T03:00:00Z");
  const store = memoryStore(() => now);
  const seen: Parameters<GereeAi["read"]>[0][] = [];
  const base = fakeAi();
  const ai: GereeAi = { ...base, read: async (i) => (seen.push(i), base.read(i)) };
  const d: GereeDeps = { store, ai, wire: fakeWire(), now: () => now, notify: async () => undefined, siteUrl: "https://ochirservice.com", pricing: DEFAULT_PRICING, library: citedLibrary(), configured: true };
  return { d, store, seen };
}

describe("хаалга 1 — шалгахаас өмнөх асуулт (context)", () => {
  it("схем: бүгд заавал биш, урт хязгаартай; хоосон эсэх", () => {
    const c = checkContextZ.parse({});
    expect(c).toEqual({ party: "", partyKind: "", side: "", worry: "" });
    expect(isEmptyContext(c)).toBe(true);
    expect(checkContextZ.safeParse({ worry: "а".repeat(1001) }).success).toBe(false);
    expect(isEmptyContext(checkContextZ.parse({ worry: "Барьцаа" }))).toBe(false);
  });

  it("гэрээний төрөл бүрт талын сонголт (бусад — чөлөөтэй)", () => {
    for (const t of CONTRACT_TYPES) expect(Array.isArray(CONTRACT_SIDES[t]), t).toBe(true);
    expect(CONTRACT_SIDES.rental).toEqual(["Түрээслэгч", "Түрээслүүлэгч"]);
    expect(CONTRACT_SIDES.other).toEqual([]);
  });

  it("createCheck → context хадгалагдана: тал, нөгөө тал дүрэмд, санаа зовнил уншилтад; гэрээний текстээр (файлгүй) шалгаж болно", async () => {
    const { d, store, seen } = setup();
    const ctx = checkContextZ.parse({ side: "Түрээслүүлэгч", partyKind: "person", worry: "Барьцаа" });
    const text = "1.1. Түрээслүүлэгч байрыг 2 жилийн хугацаатай түрээслүүлнэ. Түрээслэгч сар бүр төлбөр төлнө.\n\n4.2. Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад буцаана.";
    const { id, token, pageCount } = await createCheck(d, { type: "rental", files: [], transcript: [{ page: 1, text, unreadable: 0 }], context: ctx, test: true });
    expect(pageCount).toBe(1);
    await jobsIdle();
    expect((await store.getById(id))!.context).toEqual(ctx);
    expect(seen.map((x) => x.worry)).toEqual(["Барьцаа", "Барьцаа"]);
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.report as CheckReport).toMatchObject({ side: "b", askSide: false, org: false, worry: "Барьцаа" });
  });
  it("хүний тал таарах нэргүй бол таамаглахгүй, тайлан дээр асууна", async () => {
    const { d } = setup();
    const { token } = await createCheck(d, { type: "rental", files: [], transcript: [{ page: 1, text: "1.1. Түрээслүүлэгч байрыг 2 жилийн хугацаатай түрээслүүлнэ. Түрээслэгч сар бүр төлбөр төлнө.", unreadable: 0 }], context: checkContextZ.parse({ side: "Зуучлагч" }), test: true });
    await jobsIdle();
    expect((await viewByToken(d, token))!.report as CheckReport).toMatchObject({ askSide: true, org: null });
  });

  it("GEREE_V2 туг (анхдагч асаалттай, 0 бол хуучнаараа)", () => {
    expect(gereeConfig({}).v2).toBe(true);
    expect(gereeConfig({ GEREE_V2: "0" }).v2).toBe(false);
  });
});
