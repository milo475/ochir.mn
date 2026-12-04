"use client";

import { useEffect, useState } from "react";
import { DELIVERY_PRICE, tg } from "@/data/prices";

/**
 * Давтан хүргэлтийн демо — худалдан авагчид юу харагдахыг алхамаар:
 * SMS → хувийн линк (төлөх / алгасах) → үр дүн. Бүгд client-side, API-гүй.
 * Огноог үзэж буй өдрөөс тооцно (SMS өнөөдөр, хүргэлт 2 хоногийн дараа).
 */
type View = "sms" | "page" | "paid" | "skipped";

const SHOP = "Мяу Шоп";
const SHOP_LATIN = "Myau Shop";
const ITEM = { name: "Муурны хоол 2кг", latin: "Muurnii hool 2kg", price: 45000 };
const TOTAL = ITEM.price + DELIVERY_PRICE;

const WEEKDAY = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

/** SSR болон эхний render-т ижил байх жишээ өдөр (hydration зөрөхгүй) */
const SAMPLE_TODAY = new Date(2026, 11, 4);

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** N сарын дараах ижил өдөр (богино сард сарын сүүлийн өдөр); N сөрөг байж болно */
function addMonths(d: Date, n: number): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}

const mmdd = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
const longDate = (d: Date) => `${d.getMonth() + 1} сарын ${d.getDate()}, ${WEEKDAY[d.getDay()]}`;

export function PhoneDemo() {
  const [view, setView] = useState<View>("sms");
  const [today, setToday] = useState<Date>(SAMPLE_TODAY);

  useEffect(() => setToday(new Date()), []);

  const delivery = addDays(today, 2);
  const cutoff = addDays(today, 1);
  const next = addMonths(delivery, 1);
  const prevDelivery = addMonths(delivery, -1);
  const prevSms = addDays(prevDelivery, -2);
  const onPage = view !== "sms";

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="card overflow-hidden">
        {/* толгой: SMS-д илгээгч, хуудсанд дэлгүүр */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
              onPage ? "bg-ink text-surface" : "bg-accent text-accent-ink"
            }`}
            aria-hidden="true"
          >
            {onPage ? "М" : "O"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight text-ink">{onPage ? SHOP : "Ochir"}</p>
            <p className="text-xs text-muted">{onPage ? "Давтан хүргэлт · хувийн линк" : "SMS · өнөөдөр 10:05"}</p>
          </div>
        </div>

        <div className="min-h-[370px] px-4 py-5" aria-live="polite">
          {view === "sms" && (
            <div>
              {/* Өнгөрсөн сарын мессеж — сар бүр давтагддаг */}
              <p className="text-center text-[11px] text-muted">{mmdd(prevSms)} 10:05</p>
              <div className="mt-3 max-w-[88%] rounded-2xl rounded-bl-md bg-bg px-3.5 py-2.5 text-[15px] leading-snug text-muted">
                Ochir: {SHOP_LATIN} - {ITEM.latin} x1 {mmdd(prevDelivery)}-nd hurgegdene. Tuluh/algasah: https://…/p/Qm8rT
              </div>
              <p className="mt-5 text-center text-[11px] text-muted">Өнөөдөр 10:05</p>
              <div className="mt-3 max-w-[88%] rounded-2xl rounded-bl-md bg-bg px-3.5 py-2.5 text-[15px] leading-snug text-ink">
                Ochir: {SHOP_LATIN} - {ITEM.latin} x1 {mmdd(delivery)}-nd hurgegdene. Tuluh/algasah:{" "}
                <button
                  type="button"
                  onClick={() => setView("page")}
                  className="break-all font-semibold text-ink underline decoration-accent decoration-2 underline-offset-2"
                >
                  https://…/p/aK3xQ
                </button>
              </div>
              <p className="mt-4 text-sm text-muted">
                Худалдан авагч хүргэлт бүрийн 2 хоногийн өмнө ийм SMS авна — сар бүр. Линк дээр дараад үзээрэй.
              </p>
            </div>
          )}

          {view === "page" && (
            <div>
              <p className="text-sm text-muted">Хүргэх өдөр</p>
              <p className="mt-0.5 text-[26px] font-bold leading-tight tracking-tight text-ink">{longDate(delivery)}</p>
              <p className="mt-1.5 text-sm">
                Төлөх хугацаа <span className="font-semibold text-ink">{mmdd(cutoff)}, 20:00</span> хүртэл
              </p>
              <Receipt />
              <button type="button" onClick={() => setView("paid")} className="btn-primary mt-4 w-full">
                QPay-ээр {tg(TOTAL)} төлөх
              </button>
              <button type="button" onClick={() => setView("skipped")} className="btn-ghost mt-2.5 w-full">
                Энэ удаа алгасах
              </button>
            </div>
          )}

          {view === "paid" && (
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <CheckIcon /> Төлбөр орсон
              </p>
              <p className="mt-0.5 text-[26px] font-bold leading-tight tracking-tight text-ink">{longDate(delivery)}</p>
              <p className="mt-1.5 text-sm">Энэ өдөр хүргэнэ.</p>
              <Receipt />
              <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">
                {tg(TOTAL)} шууд <span className="font-semibold">{SHOP}</span>-ын QPay-д орлоо. Ochir мөнгө барихгүй.
              </p>
            </div>
          )}

          {view === "skipped" && (
            <div>
              <p className="text-sm text-muted">Энэ удаа алгассан</p>
              <p className="mt-0.5 text-[26px] font-bold leading-tight tracking-tight text-muted line-through decoration-2">
                {longDate(delivery)}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed">
                Давтан хүргэлт үргэлжилнэ. Дараагийн хүргэлт: <span className="font-semibold text-ink">{longDate(next)}</span> — түүний өмнө
                дахин SMS очно.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-muted">
        <span>Жишээ демо — худалдан авагчид ингэж харагдана.</span>
        {view !== "sms" && (
          <button type="button" onClick={() => setView(view === "page" ? "sms" : "page")} className="link shrink-0">
            {view === "page" ? "SMS руу буцах" : "Дахин үзэх"}
          </button>
        )}
      </div>
    </div>
  );
}

function Receipt() {
  return (
    <dl className="mt-4 border-y border-line text-sm">
      <div className="flex justify-between gap-3 py-2.5">
        <dt>{ITEM.name} × 1</dt>
        <dd className="font-medium tabular-nums text-ink">{tg(ITEM.price)}</dd>
      </div>
      <div className="flex justify-between gap-3 border-t border-line py-2.5 text-muted">
        <dt>Хүргэлт</dt>
        <dd className="tabular-nums">{tg(DELIVERY_PRICE)}</dd>
      </div>
      <div className="flex justify-between gap-3 border-t border-line py-2.5">
        <dt className="font-semibold text-ink">Нийт</dt>
        <dd className="text-base font-bold tabular-nums text-ink">{tg(TOTAL)}</dd>
      </div>
    </dl>
  );
}

function CheckIcon() {
  return (
    <svg className="h-4 w-4 text-accent" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3 8.5 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
