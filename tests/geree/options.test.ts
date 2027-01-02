import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UploadForm } from "@/components/geree/UploadForm";
import { CONTRACT_OPTIONS } from "@/lib/bichuuleh/catalog";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import { checkContextZ, checkLabel, isEmptyContext } from "@/lib/geree/context";
import { CHECK_DEFS, OTHER, checkDefByKey } from "@/lib/geree/check";
import { topicsOf } from "@/lib/geree/check/report";
import { CHECK_KINDS, isCheckKey } from "@/lib/geree/check/kinds";
import { kindTask } from "@/lib/geree/check/read";
import { CHECK_CARDS, CHECK_GROUPS, CHECK_OPTIONS, checkRulesOf, checkTypeOf } from "@/lib/geree/options";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { createCheck, jobsIdle, startPayment, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import { CONTRACT_TYPES } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { matches, nameError } from "@/lib/pick";
import { citedLibrary } from "../bichuuleh/library";

const TEXT = "1.1. Түрээслүүлэгч байрыг 2 жилийн хугацаатай түрээслүүлнэ. Түрээслэгч сар бүр төлбөр төлнө. Барьцааг гэрээ дуусахад буцаана.";

function setup() {
  const now = new Date("2026-12-30T03:00:00Z");
  const store = memoryStore(() => now);
  const seen: Parameters<GereeAi["kind"]>[0][] = [];
  const base = fakeAi();
  const d: GereeDeps = {
    store,
    ai: { ...base, kind: async (i) => (seen.push(i), base.kind(i)) },
    wire: fakeWire(),
    now: () => now,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    pricing: DEFAULT_PRICING,
    library: citedLibrary(),
    configured: true,
  };
  const run = async (type: (typeof CONTRACT_TYPES)[number], kind?: string) => {
    const r = await createCheck(d, { type, files: [], transcript: [{ page: 1, text: TEXT, unreadable: 0 }], context: checkContextZ.parse({ kind }), test: true });
    await jobsIdle();
    return { ...r, view: (await viewByToken(d, r.token))! };
  };
  return { d, store, seen, run };
}

describe("гэрээ шалгах: бүрэн жагсаалт", () => {
  it("бичүүлж болох гэрээ бүрийг шалгуулж бас болно; нэр давхардахгүй, төрөл нь бий", () => {
    const labels = CHECK_OPTIONS.map((o) => o.label);
    expect(new Set(labels).size).toBe(labels.length);
    for (const o of CONTRACT_OPTIONS) expect(labels).toContain(o.label);
    for (const o of CHECK_OPTIONS) {
      expect(CONTRACT_TYPES).toContain(o.type);
      expect(nameError(o.label)).toBeNull();
      expect(checkTypeOf(o.label), o.label).toBe(o.type);
    }
    expect(CHECK_CARDS).toHaveLength(CONTRACT_TYPES.length - 1);
  });
  it.each([
    ["banknii zeel", "Банкны зээлийн гэрээ"],
    ["ипотек", "Орон сууцны зээлийн гэрээ"],
    ["машины даатгал", "Машины даатгалын гэрээ"],
    ["франчайз", "Франчайзын гэрээ"],
    ["лизинг", "Лизингийн гэрээ"],
  ])("хайлт: «%s»", (q, label) => expect(CHECK_OPTIONS.filter((o) => matches(q, `${o.label} ${o.also ?? ""}`)).map((o) => o.label)).toContain(label));
  it("өөрөө бичсэн нэр таарахгүй бол «Бусад»: нийтлэг дүрмээр шалгана", () => {
    expect(checkTypeOf("Тэмээ хөлслөх гэрээ")).toBe("other");
    expect(checkTypeOf("хөдөлмөрийн гэрээ")).toBe("employment");
  });
  it("маягтад бүх гэрээ, өөрөө бичих талбар харагдана", () => {
    const html = renderToStaticMarkup(createElement(UploadForm, { pricing: DEFAULT_PRICING, ask: true }));
    for (const o of [...CHECK_CARDS, ...CHECK_OPTIONS]) expect(html).toContain(o.label);
    expect(html).toContain('id="check-name"');
    expect(html.match(/<details/g)).toHaveLength(CHECK_GROUPS.length);
  });
});

describe("гэрээний нэр", () => {
  it("цэвэрлэж хадгална; утас, регистр, хэт урт нэрийг авахгүй; нэр дангаараа «таны байдал» болохгүй", () => {
    const c = checkContextZ.parse({ kind: "  Лизингийн   гэрээ " });
    expect(c.kind).toBe("Лизингийн гэрээ");
    expect(isEmptyContext(c)).toBe(false);
    for (const kind of ["Гэрээ 99112233", "Гэрээ УБ90010112", "а".repeat(121)]) expect(checkContextZ.safeParse({ kind }).success, kind).toBe(false);
    expect(kindTask({ defs: CHECK_DEFS, segments: [], name: "Гэрээ </contract>", chosen: "other" })).not.toContain("Гэрээ </contract>");
  });
  it("хуудас, AI-д нэрээрээ очно; гадны төлбөрийн системд хүний бичсэн үг явахгүй", async () => {
    const { d, seen, run } = setup();
    const { view } = await run("other", "Лизингийн гэрээ");
    expect(view).toMatchObject({ status: "DONE", typeLabel: "Лизингийн гэрээ" });
    expect(seen[0]!.name).toBe("Лизингийн гэрээ");
    expect(checkLabel({ type: "loan", context: null })).toBe("Зээл");
    const pay = vi.spyOn(d.wire, "createPaymentIntent");
    const { token } = await createCheck(d, { type: "other", files: [], transcript: [{ page: 1, text: TEXT, unreadable: 0 }], context: checkContextZ.parse({ kind: "Нууц хэрэг" }) });
    await startPayment(d, token);
    expect(pay).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(pay.mock.calls)).not.toContain("Нууц хэрэг");
  });
});

describe("дүрмийн багц", () => {
  it("сонголт бүр таних дүрмийн багцтай; дүрэм нь бичигдээгүй төрөлд нийтлэг дүрэм өөрийн нэртэй нь ажиллана", () => {
    for (const o of CHECK_OPTIONS) {
      const key = checkRulesOf(o.type, o.label);
      expect(isCheckKey(key), o.label).toBe(true);
      expect(topicsOf(checkDefByKey(key) ?? OTHER).length, o.label).toBeGreaterThan(10);
    }
    expect(checkRulesOf("other", "Тэмээ хөлслөх гэрээ")).toBe("other");
    expect(Object.keys(CHECK_KINDS).length).toBeGreaterThan(50);
  });
  it.each(["rental", "loan", "employment", "other"] as const)("%s: тайлан гарна", async (type) => {
    const { view } = await setup().run(type, "Миний гэрээ");
    expect(view).toMatchObject({ status: "DONE", typeLabel: "Миний гэрээ" });
  });
});
