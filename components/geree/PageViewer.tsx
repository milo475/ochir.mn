"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const ZOOMS = [1, 2, 3, 4];
/** Зураг дээр дарахад шууд үсэг уншигдах хэмжээ */
const TAP_ZOOM = 3;

const inViewer = () => !!(window.history.state as { pageViewer?: boolean } | null)?.pageViewer;

/** Нээхийн өмнө дуудна: түүхэнд нэг алхам нэмснээр утасны «буцах» маягтаас гарахгүй, зөвхөн зургийг хаана */
export function openPageViewer(): void {
  try {
    window.history.pushState({ pageViewer: true }, "");
  } catch {
    /* түүх хориглогдсон хөтөч — «Болсон», Escape ажиллана */
  }
}

/** Нэг хуудсыг бүтэн дэлгэцээр: томруулж уншина, «Дахин авах», «Болсон» */
export function PageViewer({
  url,
  title,
  note,
  error,
  busy,
  disabled,
  onRetake,
  onClose,
}: {
  url: string;
  title: string;
  note: string | null;
  error: string | null;
  busy: boolean;
  disabled?: boolean;
  onRetake: (f: File) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const closing = useRef(false);
  const [zoom, setZoom] = useState(1);
  /** Дэлгэцэнд багтсан үеийн өргөн (px) — томруулалт үүнээс тооцогдоно */
  const [fit, setFit] = useState(0);
  /** Томруулсны дараа дэлгэцийн голд байх цэг (зургийн 0–1) */
  const focus = useRef({ x: 0.5, y: 0.5 });

  useLayoutEffect(() => {
    const d = dialog.current!;
    try {
      d.showModal();
    } catch {
      d.setAttribute("open", ""); // showModal-гүй хуучин хөтөч
    }
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
      // Хаахад фокус дарсан жижиг зураг руу буцна
      if (d.open) d.close?.();
    };
  }, []);

  useEffect(() => {
    const back = () => {
      if (!inViewer()) onClose();
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [onClose]);

  // Дахин авсан зургийг эхлээд бүтнээр нь харуулна
  useEffect(() => setZoom(1), [url]);

  useLayoutEffect(() => {
    const a = area.current!;
    const i = img.current!;
    a.scrollLeft = focus.current.x * i.offsetWidth - a.clientWidth / 2;
    a.scrollTop = focus.current.y * i.offsetHeight - a.clientHeight / 2;
  }, [zoom]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    const pop = inViewer();
    onClose();
    if (pop) window.history.back();
  }

  function zoomTo(z: number, at?: { x: number; y: number }) {
    const a = area.current!;
    const i = img.current!;
    if (zoom === 1) setFit(i.offsetWidth);
    const mid = (scroll: number, view: number, size: number) => (size > view ? (scroll + view / 2) / size : 0.5);
    focus.current = at ?? { x: mid(a.scrollLeft, a.clientWidth, i.offsetWidth), y: mid(a.scrollTop, a.clientHeight, i.offsetHeight) };
    setZoom(z);
  }

  const step = ZOOMS.indexOf(zoom);
  const zoomButton = "grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface text-xl text-ink transition-colors hover:border-ink disabled:opacity-30";
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="fixed inset-0 z-[100] m-0 h-dvh max-h-none w-full max-w-none border-0 bg-bg p-0 text-text"
      onCancel={(e) => {
        // Файл сонгох цонхыг болих (cancel) нь эндээс дамждаг — тэр үед хаахгүй
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2">
          <h2 className="flex-1 text-[16px] font-bold">{title}</h2>
          <button type="button" className={zoomButton} aria-label="Багасгах" disabled={step === 0} onClick={() => zoomTo(ZOOMS[step - 1]!)}>
            −
          </button>
          <button type="button" className={zoomButton} aria-label="Томруулах" disabled={step === ZOOMS.length - 1} onClick={() => zoomTo(ZOOMS[step + 1]!)}>
            +
          </button>
        </div>

        {/* Гараар: дээрх «+», «−» товч, сумаар гүйлгэнэ. Зураг дээр дарж томруулах нь нэмэлт */}
        <div ref={area} tabIndex={0} role="group" aria-label="Хуудасны зураг" className="flex min-h-0 flex-1 overflow-auto overscroll-contain focus-visible:-outline-offset-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={img}
            src={url}
            alt={title}
            className={`m-auto block ${zoom === 1 ? "max-h-full max-w-full cursor-zoom-in" : "max-w-none shrink-0 cursor-zoom-out"}`}
            style={zoom === 1 ? undefined : { width: fit * zoom }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              zoomTo(zoom === 1 ? TAP_ZOOM : 1, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
            }}
          />
        </div>

        <div className="border-t border-line bg-surface px-4 py-3">
          <div className="mx-auto max-w-xl">
            <div role="status">
              {busy && <p className="mb-3 text-sm text-ink">Хуудсыг бэлтгэж байна…</p>}
              {!busy && note && <p className="mb-3 rounded-lg border border-accent/50 bg-accent-soft px-3 py-2 text-sm text-ink">{note}</p>}
            </div>
            {error && (
              <p className="mb-3 rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-sm text-ink" role="alert">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn-ghost" disabled={disabled || busy} onClick={() => input.current?.click()}>
                Дахин авах
              </button>
              <button type="button" className="btn-dark" onClick={close}>
                Болсон
              </button>
            </div>
          </div>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onRetake(f);
            e.target.value = "";
          }}
        />
      </div>
    </dialog>
  );
}
