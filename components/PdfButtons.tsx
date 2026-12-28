"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PdfDoc } from "@/lib/pdf/document";
import { useInAppBrowser } from "./InAppHint";

const never = () => () => undefined;
const PDF = "application/pdf";

/** Утас PDF файл илгээх цонхтой эсэх — жижиг хоосон файлаар асууна */
function supportsShare(): boolean {
  try {
    return typeof navigator.share === "function" && !!navigator.canShare?.({ files: [new File([""], "a.pdf", { type: PDF })] });
  } catch {
    return false;
  }
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const MSG = {
  saved: "PDF файл бэлэн боллоо. Төхөөрөмжийнхөө «Татсан файл» (Downloads) хэсгээс олоорой.",
  ready: "Файл бэлэн боллоо. «Илгээх» дээр дахин нэг дараад, хаашаа явуулахаа сонгоорой.",
  savedWord: "Word файл бэлэн боллоо. Төхөөрөмжийнхөө «Татсан файл» (Downloads) хэсгээс олж, өөрөө засаж болно.",
  failedWord: "Уучлаарай, Word файл үүсгэж чадсангүй. «PDF татах» эсвэл «Хуулах» товчийг ашиглаарай.",
  failed: "Уучлаарай, PDF файл үүсгэж чадсангүй. Доорх «Хэвлэх / PDF» товчоор хэвлэх эсвэл хадгалаад үзээрэй.",
  notShared: "Уучлаарай, илгээх цонх нээгдсэнгүй. «PDF татах» дараад, татсан файлаа хавсаргаад илгээгээрэй.",
} as const;

/**
 * «PDF татах», «Word татах», «Илгээх» (PDF). Файл зөвхөн энэ төхөөрөмж дээр үүснэ — бичиг, нэр, хаяг сервер рүү явахгүй. pdf-lib, фонт
 * товч дарахад л ачаална. `doc` өөрчлөгдвөл (нэр, шүүх засвал) файлыг дахин үүсгэнэ.
 */
export function PdfButtons({ doc }: { doc: PdfDoc }) {
  const inApp = useInAppBrowser();
  const canShare = useSyncExternalStore(never, supportsShare, () => false);
  const made = useRef<{ doc: PdfDoc; file: File; missing: string[] } | null>(null);
  const working = useRef(false);
  const latest = useRef(doc);
  const [busy, setBusy] = useState<"download" | "share" | "word" | null>(null);
  const [note, setNote] = useState<{ doc: PdfDoc; text: string; bad: boolean; missing: string[] } | null>(null);

  useEffect(() => {
    latest.current = doc;
  }, [doc]);

  async function prepare() {
    if (made.current?.doc === doc) return made.current;
    const { makePdf } = await import("@/lib/pdf/make");
    const { bytes, missing } = await makePdf(doc);
    made.current = { doc, missing, file: new File([bytes as Uint8Array<ArrayBuffer>], doc.fileName, { type: PDF }) };
    return made.current;
  }

  async function run(kind: "download" | "share") {
    if (working.current) return;
    working.current = true;
    setBusy(kind);
    setNote(null);
    const say = (text: string, bad = false, missing: string[] = []) => setNote({ doc, text, bad, missing });
    try {
      const { file, missing } = await prepare();
      // Бэлтгэж байх зуур өөр бичиг рүү шилжсэн, нэрээ зассан бол хуучин файлыг өгөхгүй
      if (latest.current !== doc) return;
      if (kind === "download") {
        download(file);
        say(MSG.saved, false, missing);
        return;
      }
      try {
        await navigator.share({ files: [file] });
        if (missing.length) say("", false, missing);
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        // Хүн цонхыг өөрөө хаасан эсвэл цонх аль хэдийн нээлттэй
        if (name === "AbortError" || name === "InvalidStateError") return;
        // Бэлтгэх хооронд даралтын зөвшөөрөл дууссан — файл бэлэн тул дараагийн даралтад шууд нээгдэнэ
        if (name === "NotAllowedError") say(MSG.ready, false, missing);
        else say(MSG.notShared, true, missing);
      }
    } catch {
      if (latest.current === doc) say(MSG.failed, true);
    } finally {
      working.current = false;
      setBusy(null);
    }
  }

  async function word() {
    if (working.current) return;
    working.current = true;
    setBusy("word");
    setNote(null);
    try {
      const { makeDocx, docxName, DOCX } = await import("@/lib/docx/make");
      if (latest.current !== doc) return;
      download(new File([makeDocx(doc) as Uint8Array<ArrayBuffer>], docxName(doc), { type: DOCX }));
      setNote({ doc, text: MSG.savedWord, bad: false, missing: [] });
    } catch {
      if (latest.current === doc) setNote({ doc, text: MSG.failedWord, bad: true, missing: [] });
    } finally {
      working.current = false;
      setBusy(null);
    }
  }

  const shown = note?.doc === doc ? note : null;
  return (
    <div className="no-print mt-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary flex-1 whitespace-nowrap sm:flex-none" disabled={!!busy} onClick={() => void run("download")}>
          PDF татах
        </button>
        <button type="button" className="btn-ghost flex-1 whitespace-nowrap sm:flex-none" disabled={!!busy} onClick={() => void word()}>
          Word татах
        </button>
        {canShare && (
          <button type="button" className="btn-ghost flex-1 whitespace-nowrap sm:flex-none" disabled={!!busy} onClick={() => void run("share")}>
            Илгээх
          </button>
        )}
      </div>
      <div role="status" className="text-[14px] leading-snug">
        {busy && <p className="text-muted">{busy === "word" ? "Word" : "PDF"} файлыг тань бэлтгэж байна, түр хүлээгээрэй…</p>}
        {shown?.text && <p className={shown.bad ? "rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-ink" : "text-ink"}>{shown.text}</p>}
        {!!shown?.missing.length && (
          <p className="mt-1 text-ink">
            Эдгээр тэмдэг PDF-д дүрслэгдсэнгүй: {shown.missing.join(" ")}. Мэдээллээсээ хасаад дахин татаарай, эсвэл «Хэвлэх / PDF» товчийг ашиглаарай.
          </p>
        )}
      </div>
      {inApp && (
        <p className="text-[13px] leading-snug text-muted">
          Энэ апп дотор файл татагдахгүй байж магадгүй. Тэгвэл ••• дараад хөтчөөр нээгээд татаарай. Тэнд нэр, хаягаа дахин бөглөнө, өгсөн мэдээлэл тань зөвхөн энд хадгалагдсан.
        </p>
      )}
    </div>
  );
}
