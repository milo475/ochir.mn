import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readWizard, saveWizard, writeWizard } from "@/lib/gomdol/v2/local";

const KEY = "ochir-margaan-draft";
const EMPTY = { type: null as string | null, party: { name: "", kind: "org" }, answers: {} as Record<string, string>, evidence: [] as string[] };

function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe("Гомдол v2 — ноорог", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("юу ч бичээгүй бол ноорог үүсэхгүй (худал «сэргээлээ» гарахгүй)", () => {
    saveWizard(KEY, 0, EMPTY, EMPTY);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(readWizard(KEY, EMPTY)).toBeNull();
  });

  it("өмнөх хувилбарын үлдээсэн хоосон ноорогийг сэргээхгүй, устгана", () => {
    writeWizard(KEY, 0, EMPTY);
    expect(readWizard(KEY, EMPTY)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("бичсэн зүйлийг хадгалж сэргээнэ; буцаагаад хоосолбол устна", () => {
    const s = { ...EMPTY, type: "shop", answers: { item: "утас" } };
    saveWizard(KEY, 3, s, EMPTY);
    expect(readWizard(KEY, EMPTY)).toEqual({ step: 3, state: s });
    saveWizard(KEY, 0, EMPTY, EMPTY);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("засварт: анхны хариултаасаа өөрчлөгдөөгүй бол ноорог биш", () => {
    const initial = { ...EMPTY, type: "shop", answers: { item: "утас" } };
    saveWizard(KEY, 2, { ...initial }, initial);
    expect(readWizard(KEY, initial)).toBeNull();
    saveWizard(KEY, 2, { ...initial, answers: { item: "утас, цэнэглэгч" } }, initial);
    expect(readWizard(KEY, initial)?.state.answers).toEqual({ item: "утас, цэнэглэгч" });
  });

  it("30 хоногоос хуучныг сэргээхгүй", () => {
    saveWizard(KEY, 1, { ...EMPTY, type: "shop" }, EMPTY);
    expect(readWizard(KEY, EMPTY, Date.now() + 31 * 24 * 3600_000)).toBeNull();
  });
});
