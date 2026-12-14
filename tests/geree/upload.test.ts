import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { imageSize, parseUpload, UPLOAD_ERRORS } from "@/lib/geree/upload";

/** 1×1 PNG (жинхэнэ толгойтой) */
const png = (w = 1, h = 1) => {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
};
/** JPEG: SOI + SOF0 (өндөр, өргөн) + EOI */
const jpeg = (w = 100, h = 200) => {
  const b = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 0, 0, 0, 0xff, 0xd9]);
  return b;
};
const heic = () => new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0, 0, 0, 0]);
async function pdf(pages: number) {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([100, 100]);
  return d.save();
}
function form(...files: [Uint8Array, string, string?][]) {
  const f = new FormData();
  for (const [bytes, name, type] of files) f.append("files", new File([new Uint8Array(bytes)], name, { type: type ?? "application/octet-stream" }));
  return f;
}

describe("parseUpload", () => {
  it("2 JPEG → ok, pageCount 2, mime-ийг байтаар тогтооно", async () => {
    const r = await parseUpload(form([jpeg(), "a.jpg", "image/png"], [png(), "b.png"]));
    expect(r).toMatchObject({ ok: true, pageCount: 2 });
    if (r.ok) expect(r.files.map((f) => [f.index, f.mime])).toEqual([[0, "image/jpeg"], [1, "image/png"]]);
  });

  it("HEIC → 415", async () => {
    const r = await parseUpload(form([heic(), "IMG_0001.HEIC", "image/heic"]));
    expect(r).toEqual({ ok: false, status: 415, error: "Зөвхөн JPEG, PNG зураг эсвэл PDF оруулна уу" });
  });

  it("21 зураг → 400; файлгүй → 400", async () => {
    const r = await parseUpload(form(...Array.from({ length: 21 }, (_, i) => [jpeg(), `${i}.jpg`] as [Uint8Array, string])));
    expect(r).toMatchObject({ ok: false, status: 400 });
    expect(await parseUpload(new FormData())).toMatchObject({ ok: false, status: 400 });
  });

  it("21 хуудастай PDF → 400; 3 хуудас → ok", async () => {
    expect(await parseUpload(form([await pdf(21), "x.pdf"]))).toMatchObject({ ok: false, status: 400 });
    expect(await parseUpload(form([await pdf(3), "x.pdf"]))).toMatchObject({ ok: true, pageCount: 3 });
  });

  it("PDF + зураг хольсон, 2 PDF → 400; эвдэрсэн PDF → 400", async () => {
    expect(await parseUpload(form([await pdf(1), "x.pdf"], [jpeg(), "a.jpg"]))).toMatchObject({ ok: false, status: 400 });
    expect(await parseUpload(form([await pdf(1), "x.pdf"], [await pdf(1), "y.pdf"]))).toMatchObject({ ok: false, status: 400 });
    expect(await parseUpload(form([new TextEncoder().encode("%PDF-1.7 garbage"), "x.pdf"]))).toMatchObject({ ok: false, status: 400 });
  });

  it("хэт том файл → 413; 8000px-ээс том зураг → 400", async () => {
    const big = new Uint8Array(3 * 1024 * 1024 + 1);
    big.set(jpeg());
    expect(await parseUpload(form([big, "big.jpg"]))).toMatchObject({ ok: false, status: 413 });
    expect(await parseUpload(form([png(9000, 100), "wide.png"]))).toMatchObject({ ok: false, status: 400 });
  });

  it("15 МБ-аас том ЗУРАГ — «PDF хэт том» биш, зургийн алдаа; том PDF — PDF-ийн алдаа", async () => {
    const hugeJpeg = new Uint8Array(15 * 1024 * 1024 + 1);
    hugeJpeg.set(jpeg());
    expect(await parseUpload(form([hugeJpeg, "huge.jpg"]))).toEqual({ ok: false, status: 413, error: UPLOAD_ERRORS.imageBig });
    const hugePdf = new Uint8Array(15 * 1024 * 1024 + 1);
    hugePdf.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
    expect(await parseUpload(form([hugePdf, "huge.pdf"]))).toEqual({ ok: false, status: 413, error: UPLOAD_ERRORS.pdfBig });
  });

  it("imageSize JPEG/PNG толгойгоос", () => {
    expect(imageSize(jpeg(1568, 1200), "image/jpeg")).toEqual({ width: 1568, height: 1200 });
    expect(imageSize(png(30, 40), "image/png")).toEqual({ width: 30, height: 40 });
  });
});
