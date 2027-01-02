import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { LOGO_SRC } from "@/lib/site";

/** Лого (2026-12-23): эзний өгсөн шударга ёсны хөшөө. 2026-12-30-аас хар хөх дэвсгэртэй */
const read = (p: string) => readFileSync(p, "utf8");
const png = (src: string) => {
  const b = readFileSync(`public${src}`);
  expect(b.subarray(1, 4).toString()).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};
const icons = [
  ...[...read("app/layout.tsx").matchAll(/url: "(\/brand\/[^"]+)", sizes: "(\d+)x\d+"/g)].map((m) => ({ src: m[1]!, size: Number(m[2]) })),
  ...(JSON.parse(read("public/manifest.webmanifest")) as { icons: { src: string; sizes: string }[] }).icons.map((i) => ({ src: i.src, size: parseInt(i.sizes, 10) })),
];

describe("лого, дүрснүүд", () => {
  it("толгой, админ нэг лого ашиглана", () => {
    for (const el of [createElement(Header, { drafting: false, chat: true }), createElement(Logo)]) expect(renderToStaticMarkup(el)).toContain(`src="${LOGO_SRC}"`);
    expect(png(LOGO_SRC)).toEqual({ w: 128, h: 128 });
  });

  it("таб, утасны дүрс бүр байгаа, бичсэн хэмжээтэйгээ таарна", () => {
    expect(icons.length).toBe(5);
    for (const i of icons) expect(png(i.src), i.src).toEqual({ w: i.size, h: i.size });
  });

  it("хуучин очир тэмдгийг хаана ч ашиглахгүй", () => {
    const files = execFileSync("git", ["ls-files", "app", "components", "lib", "public/manifest.webmanifest"], { encoding: "utf8" }).trim().split("\n");
    expect(files.filter((f) => existsSync(f) && /\.(tsx?|webmanifest|css)$/.test(f) && /ochir-(logo|icon|apple)-\d/.test(read(f)))).toEqual([]);
  });
});
