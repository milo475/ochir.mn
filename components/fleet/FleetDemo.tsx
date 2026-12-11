"use client";

import { useState } from "react";
import { tg } from "@/data/prices";

/**
 * Хүргэлтийн аппын демо — нэг захиалга гурван хүний утсан дээр хэрхэн харагдах:
 * жолооч «Замд гарлаа» / «Хүргэлээ» дарахад хүлээн авагч, эзэн хоёрт шууд солигдоно.
 * Бүгд client-side, API-гүй; дэлгүүр, хүмүүс зохиомол.
 */
type View = "driver" | "recipient" | "owner";
/** 0 — жолоочид өгсөн, 1 — замд, 2 — хүргэсэн */
type Stage = 0 | 1 | 2;

const SHOP = "Мяу Шоп";
const DRIVER = "Бат";
const ORDER = { no: 12, name: "Сараа", address: "СБД, 1-р хороо, 3-р байр, 2 орц", note: "Орцны код 1234", amount: 45000 };

const TABS: { id: View; label: string }[] = [
  { id: "driver", label: "Жолооч" },
  { id: "recipient", label: "Хүлээн авагч" },
  { id: "owner", label: "Та" },
];

export function FleetDemo() {
  const [view, setView] = useState<View>("driver");
  const [stage, setStage] = useState<Stage>(0);

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div role="tablist" aria-label="Хэний утас" className="mb-3 flex rounded-xl border border-line bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`demo-tab-${t.id}`}
            aria-selected={view === t.id}
            aria-controls="demo-panel"
            onClick={() => setView(t.id)}
            className={`min-h-[40px] flex-1 rounded-lg px-2 text-sm font-semibold transition-colors ${
              view === t.id ? "bg-accent text-accent-ink" : "text-text hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-surface" aria-hidden="true">
            М
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight text-ink">{SHOP}</p>
            <p className="text-xs text-muted">
              {view === "driver" ? `Жолооч: ${DRIVER}` : view === "recipient" ? `Захиалга #${ORDER.no} · хянах линк` : "Хүргэлтийн самбар · өнөөдөр"}
            </p>
          </div>
        </div>

        <div id="demo-panel" role="tabpanel" aria-labelledby={`demo-tab-${view}`} className="min-h-[400px] px-4 py-5" aria-live="polite">
          {view === "driver" && <DriverView stage={stage} onNext={() => setStage((s) => (s < 2 ? ((s + 1) as Stage) : s))} />}
          {view === "recipient" && <RecipientView stage={stage} />}
          {view === "owner" && <OwnerView stage={stage} />}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-muted">
        <span>
          {stage === 0
            ? "Жишээ демо — «Замд гарлаа» дараад «Хүлээн авагч»-ийг үзээрэй."
            : stage === 1
              ? "Одоо «Хүлээн авагч», «Та» руу шилжиж үзээрэй."
              : "Жишээ демо — дэлгүүр, хүмүүс зохиомол."}
        </span>
        {stage > 0 && (
          <button
            type="button"
            onClick={() => {
              setStage(0);
              setView("driver");
            }}
            className="link shrink-0"
          >
            Дахин үзэх
          </button>
        )}
      </div>
    </div>
  );
}

function DriverView({ stage, onNext }: { stage: Stage; onNext: () => void }) {
  if (stage === 2) {
    return (
      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
          <CheckIcon /> #{ORDER.no} хүргэсэн
        </p>
        <p className="mt-0.5 text-[26px] font-bold leading-tight tracking-tight text-ink">Хүргэх 1</p>
        <div className="mt-4 rounded-xl border border-line p-4">
          <p className="text-sm text-muted">#13 · Хүлээж буй</p>
          <p className="mt-1.5 font-semibold text-ink">Болд</p>
          <p className="mt-0.5 text-[15px] leading-snug">ХУД, 11-р хороо, 45-р байр</p>
        </div>
        <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">
          Өнөөдөр хүргэсэн 1 · авсан <span className="font-semibold tabular-nums">{tg(ORDER.amount)}</span> — эзэнд шууд харагдана.
        </p>
      </div>
    );
  }
  const onWay = stage === 1;
  return (
    <div>
      <p className="text-[26px] font-bold leading-tight tracking-tight text-ink">Хүргэх 2</p>
      <div className={`mt-4 rounded-xl border p-4 ${onWay ? "border-accent ring-1 ring-accent" : "border-line"}`}>
        <p className="flex items-center gap-2 text-sm">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-xs font-bold text-surface" aria-hidden="true">
            1
          </span>
          <span className="tabular-nums text-muted">#{ORDER.no}</span>
          <span className={onWay ? "font-semibold text-accent-strong" : "text-muted"}>{onWay ? "Замд" : "Хүлээж буй"}</span>
        </p>
        <p className="mt-2 text-lg font-semibold leading-snug text-ink">{ORDER.name}</p>
        <p className="mt-0.5 text-[15px] leading-snug">{ORDER.address}</p>
        <p className="mt-2 rounded-lg bg-bg px-3 py-2 text-sm">{ORDER.note}</p>
        <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-sm text-muted">Авах мөнгө</span>
          <span className="text-xl font-bold tabular-nums text-ink">{tg(ORDER.amount)}</span>
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold text-ink" aria-hidden="true">
          <span className="grid min-h-[40px] place-items-center rounded-lg border border-line">Залгах</span>
          <span className="grid min-h-[40px] place-items-center rounded-lg border border-line">Газрын зураг</span>
        </div>
        <button type="button" onClick={onNext} className="btn-primary mt-2 w-full">
          {onWay ? "Хүргэлээ" : "Замд гарлаа"}
        </button>
      </div>
    </div>
  );
}

function RecipientView({ stage }: { stage: Stage }) {
  const [title, sub] =
    stage === 0
      ? ["Дараагийн хүргэлт таных", `${DRIVER} удахгүй тан руу гарна.`]
      : stage === 1
        ? [`${DRIVER} тан руу явж байна`, "Утсаа ойрхон байлгаарай."]
        : ["Хүргэгдсэн", "Баярлалаа!"];
  const steps: [string, string | null][] = [
    ["Захиалга хүлээн авсан", "10:05"],
    ["Жолоочид өгсөн", "10:20"],
    ["Замд гарсан", stage >= 1 ? "11:02" : null],
    ["Хүргэгдсэн", stage === 2 ? "11:31" : null],
  ];
  return (
    <div>
      <p className="text-[26px] font-bold leading-tight tracking-tight text-ink">{title}</p>
      <p className="mt-1.5 text-sm">{sub}</p>
      {stage === 1 && <MiniMap />}
      {stage < 2 && (
        <p className="mt-4 flex items-baseline justify-between border-y border-line py-2.5 text-sm">
          <span>Хүргэлтээр төлөх</span>
          <span className="text-base font-bold tabular-nums text-ink">{tg(ORDER.amount)}</span>
        </p>
      )}
      <ol className="mt-4 space-y-2.5 text-sm" aria-label="Явц">
        {steps.map(([label, at]) => (
          <li key={label} className="flex items-center justify-between gap-3">
            <span className={`flex items-center gap-2.5 ${at ? "font-medium text-ink" : "text-muted"}`}>
              <span className={`h-3 w-3 rounded-full border-2 ${at ? "border-accent bg-accent" : "border-line"}`} aria-hidden="true" />
              {label}
            </span>
            {at && <span className="tabular-nums text-xs text-muted">{at}</span>}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-muted">Хаяг, утас тань энэ линкэнд харагдахгүй.</p>
    </div>
  );
}

/** Жолоочийн ойролцоо байршил — зохиомол гудамж, зам */
function MiniMap() {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line bg-bg">
      <svg viewBox="0 0 320 130" className="block h-[130px] w-full" role="img" aria-label="Жолооч ойртож байна">
        <g className="stroke-line" strokeWidth="9" fill="none" strokeLinecap="round">
          <path d="M-10 40H330M-10 98H330M70-10V140M190-10V140M262-10V140" />
        </g>
        <path d="M70 98H190V40H262" fill="none" className="stroke-accent" strokeWidth="3.5" strokeDasharray="7 6" strokeLinecap="round" />
        <circle cx="128" cy="98" r="9" className="fill-ink" />
        <circle cx="128" cy="98" r="3.5" className="fill-surface" />
        <path d="M262 22a9 9 0 0 0-9 9c0 6.5 9 15 9 15s9-8.5 9-15a9 9 0 0 0-9-9z" className="fill-accent" />
        <circle cx="262" cy="31" r="3" className="fill-accent-ink" />
      </svg>
      <p className="border-t border-line px-3 py-1.5 text-[11px] text-muted">Ойролцоо байршил · сая</p>
    </div>
  );
}

function OwnerView({ stage }: { stage: Stage }) {
  const rows: { no: number; name: string; driver: string | null; status: string; tone: "wait" | "go" | "done" | "none" }[] = [
    {
      no: ORDER.no,
      name: ORDER.name,
      driver: DRIVER,
      status: stage === 0 ? "Жолоочид өгсөн" : stage === 1 ? "Замд" : "Хүргэсэн",
      tone: stage === 0 ? "wait" : stage === 1 ? "go" : "done",
    },
    { no: 13, name: "Болд", driver: DRIVER, status: "Жолоочид өгсөн", tone: "wait" },
    { no: 14, name: "Ганаа", driver: null, status: "Жолоочгүй", tone: "none" },
  ];
  const tone = {
    wait: "border-line text-text",
    go: "border-accent text-accent-strong",
    done: "border-ink bg-ink text-surface",
    none: "border-line text-muted",
  };
  return (
    <div>
      <dl className="grid grid-cols-3 gap-2">
        {[
          ["Явж буй", stage === 2 ? 1 : 2],
          ["Хүргэсэн", stage === 2 ? 1 : 0],
          ["Цуглуулсан", stage === 2 ? tg(ORDER.amount) : "0₮"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line p-2.5">
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="mt-0.5 text-[15px] font-bold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
        {rows.map((r) => (
          <li key={r.no} className="flex items-center justify-between gap-3 px-3.5 py-3">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink">
                <span className="mr-1.5 font-normal tabular-nums text-muted">#{r.no}</span>
                {r.name}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{r.driver ? `Жолооч: ${r.driver}` : "Жолоочид өгөөгүй"}</span>
            </span>
            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone[r.tone]}`}>{r.status}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">
        {stage === 0 ? "Жолооч товч дармагц энд шууд солигдоно — залгаж асуух хэрэггүй." : "Бат юу хийж байгааг утас цохилгүй харж байна."}
      </p>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="h-4 w-4 text-accent" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3 8.5 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
