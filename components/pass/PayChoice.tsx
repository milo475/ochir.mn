"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { send } from "@/components/minii/api";
import { PayNote } from "@/components/PayNote";
import type { DocKind } from "@/lib/account/kinds";
import type { PassOffer } from "@/lib/pass/offer";

/** Захиалгын хуудасны төлөх хэсэг: багцад бичиг үлдсэн бол эхлээд түүнийгээ санал болгоно */
export function PayChoice({ kind, token, offer, label, busy, onPay, onDone }: { kind: DocKind; token: string; offer?: PassOffer; label: string; busy: boolean; onPay: () => void; onDone: () => Promise<void> }) {
  const router = useRouter();
  const [using, setUsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = offer?.left ?? 0;
  const buying = !left && !!offer?.onSale;

  // Өөр цонхонд багц аваад буцаж ирэхэд үлдэгдэл нь харагдана
  useEffect(() => {
    if (!buying) return;
    const back = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [buying, router]);

  async function use() {
    setUsing(true);
    setError(null);
    try {
      await send("/api/erh/bichig", "POST", { kind, token });
      await onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
      router.refresh();
    }
    setUsing(false);
  }

  return (
    <>
      {left > 0 && (
        <div className="space-y-3 rounded-lg border border-accent/50 bg-accent-soft p-4">
          <p className="text-[15px] leading-relaxed text-ink">
            Таны багцад <b className="font-semibold">{left} бичиг</b> үлдсэн. Нэгийг нь энд ашиглавал төлбөр төлөхгүй, шууд эхэлнэ. Бичиг гарахгүй бол багцад тань буцааж нэмнэ.
          </p>
          <button type="button" className="btn-primary w-full sm:w-auto" disabled={using || busy} onClick={() => void use()}>
            {using ? "Эхлүүлж байна…" : "Багцаасаа ашиглах"}
          </button>
        </div>
      )}
      {error && (
        <p className="rounded-lg border border-tertiary/40 px-3 py-2 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}
      <button type="button" className={`${left > 0 ? "btn-ghost" : "btn-primary"} w-full sm:w-auto`} disabled={busy || using} onClick={onPay}>
        {busy ? "Нээж байна…" : label}
      </button>
      <PayNote />
      {buying && (
        <p className="text-[14px] leading-relaxed text-text">
          Хэд хэдэн бичиг, олон хуулийн асуулттай бол{" "}
          <a href="/chat?erh=week" className="link" target="_blank" rel="noopener noreferrer">
            багц авах
          </a>{" "}
          боломжтой. Аваад энэ хуудас руугаа буцаж ирэхэд багцаасаа ашиглаж болно.
        </p>
      )}
    </>
  );
}
