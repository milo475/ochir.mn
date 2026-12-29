import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

/**
 * `isAdmin()` Promise буцаадаг. `await`-гүй бичвэл `!isAdmin()` үргэлж false болж, админ хүн бүрт нээгдэнэ —
 * TypeScript үүнийг алдаа гэж үздэггүй тул энд шалгана.
 */
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
const read = (f: string) => readFileSync(f, "utf8");
const admin = files("app/admin");

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

describe("админы хамгаалалт", () => {
  it("isAdmin() бүр await-тай", () => {
    const bare = [...files("app"), ...files("components")].flatMap((f) => (read(f).match(/^.*\bisAdmin\(\).*$/gm) ?? []).filter((l) => !/await isAdmin\(\)/.test(l)).map((l) => `${f}: ${l.trim()}`));
    expect(bare).toEqual([]);
  });

  it("хуульчийн хуудас: isLawyer() бүр await-тай, нэвтрээгүй хүн хариу илгээж чадахгүй", async () => {
    const bare = [...files("app"), ...files("components")].flatMap((f) => (read(f).match(/^.*\bisLawyer\(\).*$/gm) ?? []).filter((l) => !/await isLawyer\(\)/.test(l)));
    expect(bare).toEqual([]);
    vi.stubEnv("LAWYER_PASSWORD", "huulchiin-nuuts-ug");
    const { sendAnswer } = await import("@/app/huulch/actions");
    await expect(sendAnswer(undefined, new FormData())).rejects.toThrow("REDIRECT /huulch");
  });

  it("админы хуудас, хаяг бүр нэвтэрснийг шалгана", () => {
    const entries = admin.filter((f) => /\/(page|route)\.tsx?$/.test(f));
    expect(entries.length).toBeGreaterThanOrEqual(7);
    expect(entries.filter((f) => !read(f).includes("await isAdmin()"))).toEqual([]);
  });

  it("нэвтрээгүй хүн админы нэг ч үйлдэл хийж чадахгүй", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "zuv-nuuts-ug");
    const actions = { ...(await import("@/app/admin/order-actions")), ...(await import("@/app/admin/geree/actions")) } as Record<string, (...a: unknown[]) => Promise<unknown>>;
    expect(Object.keys(actions).length).toBeGreaterThanOrEqual(5);
    for (const [name, run] of Object.entries(actions)) await expect(run(new FormData(), new FormData()), name).rejects.toThrow("REDIRECT /admin");
  });

  it("нэвтрээгүй хүн туршилтын хаягийг ажиллуулж чадахгүй", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "zuv-nuuts-ug");
    for (const m of [await import("@/app/admin/geree/test/route"), await import("@/app/admin/gomdol/test/route"), await import("@/app/admin/bichuuleh/test/route"), await import("@/app/admin/chat/test/route")]) {
      expect((await m.POST(new Request("https://ochirservice.com/x", { method: "POST" }))).status).toBe(401);
    }
  });
});
