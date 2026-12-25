import { afterEach, describe, expect, it, vi } from "vitest";
import { BLURRY_BELOW, DARK_BELOW, isUnclear, measureQuality } from "@/components/geree/quality";
import { resizeToJpeg } from "@/components/geree/resize";

/** Оруулсан зургийн тод байдал, гэрэл (2026-12-25). Зохиомол хуудас: цайвар цаас, үсэг шиг нарийн зураасууд */

const W = 640;
const H = 896;

/** Тогтмол «санамсаргүй» тоо — тест үргэлж ижил үр дүнтэй */
function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** `lines` мөр бичигтэй хуудас (саарал, 0–255) */
function page(lines: number): Float64Array {
  const g = new Float64Array(W * H).fill(240);
  const r = random(7);
  for (let l = 0; l < lines; l++) {
    const y0 = 60 + l * 20;
    for (let x = 70; x < W - 70; x += 4 + Math.floor(r() * 4)) {
      const top = Math.floor(r() * 4);
      for (let y = y0 + top; y < y0 + 10; y++) for (let k = 0; k < 2; k++) g[y * W + x + k] = 40;
      if (r() > 0.5) for (let k = 0; k < 5; k++) g[(y0 + 5) * W + x + k] = 40;
    }
  }
  return g;
}

/** Гурван удаагийн дундаж — фокус алдсантай төстэй бүдгэрэлт */
function blur(g: Float64Array, r: number): Float64Array {
  let a = g;
  for (let pass = 0; pass < 3; pass++) {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const) {
      const b = new Float64Array(a.length);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          let sum = 0;
          for (let k = -r; k <= r; k++) sum += a[Math.min(H - 1, Math.max(0, y + k * dy)) * W + Math.min(W - 1, Math.max(0, x + k * dx))]!;
          b[y * W + x] = sum / (2 * r + 1);
        }
      a = b;
    }
  }
  return a;
}

/** Гэрэл, камерын шуугиан нэмээд RGBA болгоно */
function photo(g: Float64Array, light = 1, noise = 4): Uint8ClampedArray {
  const r = random(11);
  const d = new Uint8ClampedArray(g.length * 4);
  g.forEach((v, i) => {
    const n = v * light + (r() + r() - 1) * noise;
    d.set([n, n, n, 255], i * 4);
  });
  return d;
}
const check = (g: Float64Array, light?: number, noise?: number) => measureQuality(photo(g, light, noise), W, H);

describe("хуудасны зургийн чанар", () => {
  const text = page(38);

  it("тод хуудас — сануулахгүй, босгоос хол", () => {
    const q = check(text);
    expect(q.sharpness).toBeGreaterThan(BLURRY_BELOW * 2);
    expect(q.brightness).toBeGreaterThan(DARK_BELOW * 2);
    expect(isUnclear(q)).toBe(false);
  });

  it("бага зэрэг зөөлөн, эсвэл гэрэл багатай ч уншигдах хуудас — сануулахгүй", () => {
    expect(isUnclear(check(blur(text, 1)))).toBe(false);
    expect(isUnclear(check(text, 0.5, 10))).toBe(false);
  });

  it.each([3, 5])("илт бүдэг — сануулна (%s)", (r) => {
    const q = check(blur(text, r));
    expect(q.sharpness).toBeLessThan(BLURRY_BELOW);
    expect(isUnclear(q)).toBe(true);
  });

  it("харанхуй — сануулна", () => {
    const q = check(text, 0.15);
    expect(q.brightness).toBeLessThan(DARK_BELOW);
    expect(isUnclear(q)).toBe(true);
  });

  it("бараг цагаан хуудас: хоосон, гарын үсгийн нэг мөр, сүүдэртэй — сануулахгүй", () => {
    const shadow = page(0).map((v, i) => v * (1 - 0.45 * Math.min(1, Math.max(0, ((i % W) - 250) / 90))));
    for (const g of [page(0), page(1), page(2), shadow]) expect(isUnclear(check(g))).toBe(false);
    expect(check(page(0)).sharpness).toBeNull();
  });

  it("маш жижиг зураг — алдаагүй, дүгнэлтгүй", () => {
    expect(measureQuality([255, 255, 255, 255], 1, 1)).toEqual({ brightness: 255, sharpness: null });
  });
});

describe("тооцоо бүтэхгүй байсан ч зураг орно", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("getImageData хориглогдсон (зарим хөтөч) — зураг бэлэн, сануулгагүй", async () => {
    const blob = new Blob(["jpeg"]);
    vi.stubGlobal("createImageBitmap", async () => ({ width: 100, height: 140, close() {} }));
    vi.stubGlobal("document", {
      createElement: () => ({
        width: 0,
        height: 0,
        toBlob: (cb: (b: Blob) => void) => cb(blob),
        getContext: () => ({
          fillRect() {},
          drawImage() {},
          getImageData() {
            throw new Error("SecurityError");
          },
        }),
      }),
    });
    expect(await resizeToJpeg(new Blob(["x"]))).toEqual({ blob, unclear: false });
  });
});
