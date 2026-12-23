import { beforeEach, describe, expect, it, vi } from "vitest";

/** Нэг хөтөч: күүки, хаяг нь тусдаа */
type Browser = { jar: Map<string, string>; ip: string };
const h = vi.hoisted(() => ({ browser: { jar: new Map<string, string>(), ip: "" } as { jar: Map<string, string>; ip: string }, notes: [] as string[], checked: 0 }));

vi.mock("next/headers", () => ({
  cookies: async () => {
    const { jar } = h.browser;
    return {
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
      set: (name: string, value: string) => void jar.set(name, value),
      delete: (o: { name: string }) => void jar.delete(o.name),
    };
  },
  headers: async () => new Headers({ "x-forwarded-for": h.browser.ip }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/notify", () => ({ notifyText: async (t: string) => void h.notes.push(t) }));
vi.mock("@/lib/auth", async (orig) => {
  const real = await orig<typeof import("@/lib/auth")>();
  return { ...real, checkPassword: (s: string) => (h.checked++, real.checkPassword(s)) };
});

const PW = "zuv-nuuts-ug";
const browser = (ip: string): Browser => ({ jar: new Map(), ip });
const MIN = 60_000;

/** "in" = нэвтэрсэн, эсрэг тохиолдолд хүнд харагдах алдаа */
async function attempt(b: Browser, password: string): Promise<string> {
  const { login } = await import("@/app/admin/actions");
  h.browser = b;
  const f = new FormData();
  f.set("password", password);
  const p = login(undefined, f).then(
    (r) => r?.error ?? "?",
    (e: Error) => (e.message.startsWith("REDIRECT") ? "in" : Promise.reject(e)),
  );
  await vi.advanceTimersByTimeAsync(500);
  return p;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: new Date("2026-12-23T04:00:00Z") });
  vi.stubEnv("ADMIN_PASSWORD", PW);
  h.notes = [];
  h.checked = 0;
});

describe("админы нэвтрэлт: оролдлогын хязгаар", () => {
  it("зөв нууц үгээр нэвтэрнэ, буруугаар нэвтрэхгүй", async () => {
    const b = browser("1.1.1.1");
    expect(await attempt(b, "buruu")).toBe("Нууц үг буруу байна");
    expect(b.jar.has("ochir_admin")).toBe(false);
    expect(await attempt(b, PW)).toBe("in");
    expect(b.jar.has("ochir_admin")).toBe(true);
  });

  it("5 удаа буруу бол 15 минут түгжинэ — зөв нууц үг ч орохгүй, хэдэн минут хүлээхийг хэлнэ", async () => {
    const b = browser("1.1.1.1");
    for (let i = 0; i < 5; i++) expect(await attempt(b, `buruu${i}`)).toBe("Нууц үг буруу байна");
    const locked = await attempt(b, PW);
    expect(locked).toMatch(/^Олон удаа буруу оруулсан байна\. \d+ минутын дараа дахин оролдоно уу$/);
    expect(b.jar.has("ochir_admin")).toBe(false);
    expect(h.checked).toBe(5);
    vi.advanceTimersByTime(15 * MIN);
    expect(await attempt(b, PW)).toBe("in");
  });

  it("зэрэг явуулсан олон хүсэлт хязгаарыг тойрохгүй", async () => {
    const b = browser("1.1.1.1");
    const all = await Promise.all(Array.from({ length: 50 }, (_, i) => attempt(b, `buruu${i}`)));
    expect(h.checked).toBe(5);
    expect(all.filter((x) => x.startsWith("Олон удаа"))).toHaveLength(45);
  });

  it("хаягаа солиод ч 15 минутад нийт 30-аас олон удаа таах боломжгүй", async () => {
    for (let i = 0; i < 200; i++) await attempt(browser(`9.9.${i >> 8}.${i & 255}`), `buruu${i}`);
    expect(h.checked).toBe(30);
  });

  it("халдлагын үед ч эзэн урьд нэвтэрсэн төхөөрөмжөөсөө нэвтэрнэ, харин тэр төхөөрөмж ч хязгаартай", async () => {
    const owner = browser("1.1.1.1");
    expect(await attempt(owner, PW)).toBe("in");
    owner.jar.delete("ochir_admin"); // гарсан
    for (let i = 0; i < 40; i++) await attempt(browser(`9.9.9.${i}`), "buruu");
    for (let i = 0; i < 8; i++) await attempt(browser("1.1.1.1"), "buruu"); // эзний хаягийг дуурайсан
    expect(await attempt(browser("2.2.2.2"), PW)).toMatch(/^Олон удаа/);
    expect(await attempt(owner, PW)).toBe("in");
    for (let i = 0; i < 5; i++) await attempt(owner, "buruu");
    expect(await attempt(owner, PW)).toMatch(/^Олон удаа/);
  });

  it("төхөөрөмжийн тэмдгийг хуурамчаар хийж болохгүй", async () => {
    for (let i = 0; i < 100; i++) {
      const b = browser(`9.9.9.${i}`);
      b.jar.set("ochir_admin_device", `${i}.${"a".repeat(64)}`);
      await attempt(b, "buruu");
    }
    expect(h.checked).toBe(30);
  });

  it("зөв нэвтэрвэл өмнөх алдаа тоологдохгүй", async () => {
    const b = browser("1.1.1.1");
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 4; i++) await attempt(b, "buruu");
      expect(await attempt(b, PW)).toBe("in");
    }
  });

  it("түгжигдвэл эзэнд цагт нэг л удаа мэдэгдэнэ; нууц үг, хаяг бичихгүй", async () => {
    for (let i = 0; i < 100; i++) await attempt(browser(`9.9.9.${i % 7}`), "taasan-ug");
    expect(h.notes).toHaveLength(1);
    expect(h.notes[0]).toMatch(/^🔐 Админ/);
    expect(h.notes[0]).not.toMatch(/taasan-ug|9\.9\.9/);
    vi.advanceTimersByTime(61 * MIN);
    for (let i = 0; i < 10; i++) await attempt(browser("9.9.9.1"), "taasan-ug");
    expect(h.notes).toHaveLength(2);
  });
});
