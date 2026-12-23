"use client";

import { useEffect, useRef, useState } from "react";
import { ImageDecodeError, resizeToJpeg } from "./resize";

export interface PageItem {
  key: string;
  kind: "image" | "pdf";
  blob: Blob;
  /** Зургийн урьдчилсан харагдац (PDF-д null) */
  url: string | null;
  name: string;
  /** Хуудасны тоо: зураг 1, PDF хөтөч дээр тоолсон — үнэ тооцоход (lib/geree/price.ts) */
  pages: number;
}

const MAX_PAGES = 20;
const MAX_PDF_BYTES = 15 * 1024 * 1024;

export const PICK_ERRORS = {
  decode: "Уучлаарай, энэ зургийг уншиж чадсангүй (жишээ нь HEIC). JPEG, PNG зураг эсвэл PDF оруулаарай.",
  mixed: "Нэг PDF, эсвэл зөвхөн зургууд оруулаарай. Хоёуланг нь хамт оруулах боломжгүй.",
  onePdf: "Нэг удаад нэг PDF оруулаарай.",
  tooMany: `${MAX_PAGES} хүртэл хуудас оруулах боломжтой.`,
  pdfBig: "PDF хэт том байна (15 МБ хүртэл).",
  pdfPages: `PDF ${MAX_PAGES} хүртэл хуудастай байвал болно.`,
  pdfBroken: "Уучлаарай, PDF-ийг нээж чадсангүй. Нууц үггүй, бүтэн файл оруулаарай.",
} as const;

/** Сонгосон хуудсуудын нийт тоо */
export const pageTotal = (items: PageItem[]) => items.reduce((n, i) => n + i.pages, 0);

/** PDF-ийн хуудсыг хөтөч дээр сервертэй ижил аргаар (pdf-lib) тоолно — PDF сонгоход л ачаална */
async function countPdfPages(f: Blob): Promise<number> {
  const { pdfPageCount } = await import("@/lib/geree/pdf");
  return pdfPageCount(new Uint8Array(await f.arrayBuffer()));
}

let seq = 0;
const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

/** Хуудсуудаа сонгох, дараалал засах. Зургийг 2576px JPEG болгоно. */
export function PagePicker({ items, onChange, disabled }: { items: PageItem[]; onChange: (items: PageItem[]) => void; disabled?: boolean }) {
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);

  // Гарахдаа урьдчилсан зургийн URL-уудыг суллана
  useEffect(() => () => latest.current.forEach((i) => i.url && URL.revokeObjectURL(i.url)), []);

  async function add(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    setBusy(true);
    let next = [...latest.current];
    try {
      for (const f of Array.from(list)) {
        if (isPdf(f)) {
          if (next.some((i) => i.kind === "image")) throw new Error(PICK_ERRORS.mixed);
          if (next.some((i) => i.kind === "pdf")) throw new Error(PICK_ERRORS.onePdf);
          if (f.size > MAX_PDF_BYTES) throw new Error(PICK_ERRORS.pdfBig);
          let pages: number;
          try {
            pages = await countPdfPages(f);
          } catch {
            throw new Error(PICK_ERRORS.pdfBroken);
          }
          if (pages < 1) throw new Error(PICK_ERRORS.pdfBroken);
          if (pages > MAX_PAGES) throw new Error(PICK_ERRORS.pdfPages);
          next = [...next, { key: `p${++seq}`, kind: "pdf", blob: f, url: null, name: f.name, pages }];
          continue;
        }
        if (next.some((i) => i.kind === "pdf")) throw new Error(PICK_ERRORS.mixed);
        if (next.length >= MAX_PAGES) throw new Error(PICK_ERRORS.tooMany);
        let blob: Blob;
        try {
          blob = await resizeToJpeg(f);
        } catch (e) {
          throw new Error(e instanceof ImageDecodeError ? PICK_ERRORS.decode : PICK_ERRORS.decode);
        }
        next = [...next, { key: `i${++seq}`, kind: "image", blob, url: URL.createObjectURL(blob), name: f.name, pages: 1 }];
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : PICK_ERRORS.decode);
    } finally {
      onChange(next);
      setBusy(false);
      if (camera.current) camera.current.value = "";
      if (picker.current) picker.current.value = "";
    }
  }

  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  }

  function remove(i: number) {
    const it = items[i];
    if (it?.url) URL.revokeObjectURL(it.url);
    onChange(items.filter((_, k) => k !== i));
    setError(null);
  }

  const hasPdf = items.some((i) => i.kind === "pdf");
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-dark" disabled={disabled || busy || hasPdf} onClick={() => camera.current?.click()}>
          Зураг авах
        </button>
        <button type="button" className="btn-ghost" disabled={disabled || busy} onClick={() => picker.current?.click()}>
          Файл сонгох
        </button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => add(e.target.files)} />
      <input ref={picker} type="file" accept="image/*,application/pdf" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => add(e.target.files)} />
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        Хуудас бүрийг тус тусад нь, гэрэлтэй газар бүтнээр нь аваарай. 20 хүртэл зураг эсвэл 20 хүртэл хуудастай нэг PDF.
      </p>

      {busy && (
        <p className="mt-3 text-sm text-ink" role="status">
          Хуудсуудыг бэлтгэж байна…
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-sm text-ink" role="alert">
          {error}
        </p>
      )}

      {items.length > 0 && (
        <ol className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label="Оруулсан хуудсууд">
          {items.map((it, i) => (
            <li key={it.key} className="relative overflow-hidden rounded-lg border border-line bg-surface">
              {it.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.url} alt={`${i + 1}-р хуудас`} className="aspect-[3/4] w-full object-cover" />
              ) : (
                <div className="grid aspect-[3/4] place-items-center bg-bg p-2 text-center">
                  <span className="text-lg font-bold text-ink">PDF</span>
                  <span className="text-[13px] font-semibold text-ink">{it.pages} хуудас</span>
                  <span className="line-clamp-2 break-all text-[11px] text-muted">{it.name}</span>
                </div>
              )}
              <span className="absolute left-1.5 top-1.5 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-surface">{i + 1}</span>
              <div className="flex border-t border-line">
                <button type="button" className="min-h-[36px] flex-1 text-sm text-ink disabled:opacity-30" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`${i + 1}-р хуудсыг өмнө нь`}>
                  ←
                </button>
                <button type="button" className="min-h-[36px] flex-1 border-x border-line text-sm text-ink disabled:opacity-30" disabled={disabled || i === items.length - 1} onClick={() => move(i, 1)} aria-label={`${i + 1}-р хуудсыг дараа нь`}>
                  →
                </button>
                <button type="button" className="min-h-[36px] flex-1 text-sm text-ink disabled:opacity-30" disabled={disabled} onClick={() => remove(i)} aria-label={`${i + 1}-р хуудсыг хасах`}>
                  ×
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Сонгосон хуудсуудыг дарааллаар нь FormData-д */
export function appendPages(form: FormData, items: PageItem[]): void {
  items.forEach((it, i) => {
    const n = String(i + 1).padStart(2, "0");
    form.append("files", new File([it.blob], it.kind === "pdf" ? "contract.pdf" : `page-${n}.jpg`, { type: it.kind === "pdf" ? "application/pdf" : "image/jpeg" }));
  });
}
