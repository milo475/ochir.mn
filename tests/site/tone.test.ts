import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Хэллэг (2026-12-23, эзний хүсэлт): зочинд тушаахгүй — «шалгуул» биш «шалгуулаарай», «шалгаж өгье» */
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "app", "components", "lib/site.ts", "lib/nav.ts", "lib/geree/upload.ts", "lib/geree/transcript.ts", "lib/gomdol/v3", "lib/guide", "data/faq.ts"], { encoding: "utf8" })
  .trim()
  .split("\n")
  // админ, хуулийн албан бичвэр (нөхцөл, нууцлал), жишээ гэрээ/бичиг энд хамаарахгүй
  .filter((f) => existsSync(f) && /\.tsx?$/.test(f) && !/^app\/(admin|terms|privacy)\/|landing\/(FinePrint|sample)/.test(f));
const copy = (f: string) =>
  readFileSync(f, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/gm, "");
const find = (re: RegExp) => files.flatMap((f) => [...copy(f).matchAll(re)].map((m) => `${f}: ${m[0]}`));
const word = (w: string) => new RegExp(`(?<![А-Яа-яӨөҮүЁё])(?:${w})(?![А-Яа-яӨөҮүЁё-])`, "gi");

describe("зочинд харагдах хэллэг", () => {
  it("тушаасан үйл үг байхгүй", () => {
    expect(files.length).toBeGreaterThan(40);
    expect(find(word("шалгуул|бичүүл|засуул|хариул|оруул|илгээ|төл|ав|бич|сонго|хадгал"))).toEqual([]);
  });

  it("«ёстой», «бүү», «хольж болохгүй» гэж хориглохгүй", () => {
    expect(find(word("ёстой|бүү|битгий|хориотой|болохгүй\\."))).toEqual([]);
  });

  it("алдааны мэдээ «Уучлаарай»-аар эхэлнэ", () => {
    expect(find(/"(?:Алдаа гарлаа|Илгээж чадсангүй|Устгаж чадсангүй|Төлбөрийн хуудас нээгдсэнгүй|Төлбөрийн систем түр)[^"]*"/g)).toEqual([]);
  });
});
