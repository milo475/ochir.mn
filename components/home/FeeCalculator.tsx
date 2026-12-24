"use client";

import { useState } from "react";
import { tg } from "@/data/prices";
import { FEE_SOURCE, feeEstimate } from "@/lib/gomdol/v2/fee";

const AMOUNTS = [500_000, 1_000_000, 5_000_000, 20_000_000];
const START = 5_000_000;
const percent = (part: number, whole: number) => ((part / whole) * 100).toFixed(1).replace(".", ",").replace(",0", "");

/** Үнэгүй тооцоолуур: нэхэх дүнгээс улсын тэмдэгтийн хураамж. Хөтөч дээр тооцдог тул бичсэн дүн хаашаа ч явахгүй. */
export function FeeCalculator() {
  const [raw, setRaw] = useState(tg(START));
  const r = feeEstimate(raw);
  return (
    <div className="card mt-6 grid overflow-hidden md:grid-cols-[1.15fr_1fr]">
      <div className="p-5 sm:p-8">
        <label htmlFor="fee-amount" className="text-[16px] font-semibold text-ink">
          Хэдэн төгрөг нэхэх вэ?
        </label>
        <input
          id="fee-amount"
          className="field mt-2 h-14 text-[20px] font-semibold"
          inputMode="numeric"
          autoComplete="off"
          maxLength={24}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onFocus={(e) => e.target.select()}
          aria-describedby="fee-note"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {AMOUNTS.map((n) => {
            const on = r?.valueMnt === n;
            return (
              <button
                key={n}
                type="button"
                aria-pressed={on}
                onClick={() => setRaw(tg(n))}
                className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
              >
                {tg(n)}
              </button>
            );
          })}
        </div>
        <p id="fee-note" className="mt-5 text-[14px] leading-relaxed text-muted">
          <a href={FEE_SOURCE.url} target="_blank" rel="noopener noreferrer" className="link">
            {FEE_SOURCE.law}
          </a>{" "}
          {FEE_SOURCE.paragraph}-ээр тооцов ({FEE_SOURCE.checked.replaceAll("-", ".")}-нд шалгасан). Дүнг шүүх эцэслэн тогтооно. Ажил олгогчтой маргаанд эхлээд
          хөдөлмөрийн маргааны комисст ханддаг тул энд хамаарахгүй.
        </p>
      </div>
      <div className="flex flex-col justify-center bg-ink p-5 text-surface sm:p-8">
        <output htmlFor="fee-amount" aria-live="polite" className="block">
          {r ? (
            <>
              <span className="block text-[15px] text-surface/75">{tg(r.valueMnt)} нэхэхэд хураамж нь</span>
              <span className="mt-1 block text-[clamp(34px,10vw,52px)] font-bold leading-tight tracking-tight text-accent">{tg(r.feeMnt)}</span>
              {r.feeMnt < r.valueMnt && <span className="mt-1 block text-[15px] text-surface/75">Нэхэх дүнгийн {percent(r.feeMnt, r.valueMnt)} хувь</span>}
            </>
          ) : (
            <span className="block text-[17px] leading-relaxed">Дүнгээ тоогоор бичээрэй. Жишээ нь: {tg(450_000)}</span>
          )}
        </output>
        <p className="mt-5 border-t border-surface/20 pt-4 text-[15px] leading-relaxed text-surface/85">
          Гомдол бичүүлэхэд энэ тооцоог, аль шүүхэд өгөхийг тайланд нь хамт бичиж өгнө. Хураамж манай үйлчилгээний үнэд ордоггүй.
        </p>
      </div>
    </div>
  );
}
