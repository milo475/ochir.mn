"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { pageLink, shareLink, type ShareNavigator, type ShareResult } from "@/lib/share-link";
import { CopyButton } from "./geree/CopyButton";

const never = () => () => undefined;

const NOTE: Partial<Record<ShareResult, string>> = {
  copied: "Хуваалцах цэс нээгдсэнгүй. Линкийг тань хууллаа, өөртөө явуулаад хадгалаарай.",
  failed: "Уучлаарай, хуваалцах цэс нээгдсэнгүй. Хөтчийн дээд талын хаягийг хуулж аваарай.",
};

/** Бичиг зөвхөн нууц линкээр нээгддэг, алдвал зөвхөн админ шинээр гаргана — гэрээ, гомдлын хуудсанд хоёуланд нь */
export function SaveLink({ what, inAccount }: { what: "Тайлан" | "Бичиг"; inAccount: boolean }) {
  // Хуваалцах цэсгүй хөтөч дээр «Өөртөө илгээх» товч харагдахгүй
  const canShare = useSyncExternalStore(
    never,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [note, setNote] = useState<string | null>(null);

  async function send() {
    setNote(null);
    const title = what === "Тайлан" ? "Тайлангийн линк" : "Бичгийн линк";
    const r = await shareLink(navigator as ShareNavigator, title, pageLink(location));
    setNote(NOTE[r] ?? null);
  }

  // Бүртгэлээс нээсэн линк гарахад хаагддаг тул хадгалахыг санал болгохгүй
  if (inAccount) {
    return (
      <section className="no-print rounded-lg border border-line bg-surface p-3.5 text-[14px] leading-snug text-ink" aria-label="Бүртгэлд байгаа">
        <p className="font-semibold">{what} тань бүртгэлд хадгалагдсан</p>
        <p className="mt-1 text-text">
          <Link href="/minii-bichig" className="link">
            Миний бичгүүд
          </Link>{" "}
          хуудаснаас хүссэн үедээ нээнэ. Бэлэн болсон {what.toLowerCase()} өөрөө устгах хүртэл тань үлдэнэ.
        </p>
      </section>
    );
  }

  return (
    <section className="no-print rounded-lg border border-line bg-surface p-3.5 text-[14px] leading-snug text-ink" aria-label="Линкээ хадгалах">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Энэ линкээ хадгалаарай</p>
          <p className="mt-1 text-text">{what} тань зөвхөн энэ линкээр нээгддэг тул бусдад өгөхгүй байгаарай.</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <CopyButton text={typeof window === "undefined" ? "" : pageLink(location)} label="Линк хуулах" className="!min-h-[44px]" />
          {canShare && (
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
              onClick={() => void send()}
            >
              Өөртөө илгээх
            </button>
          )}
        </div>
      </div>
      {note && (
        <p className="mt-2" role="status">
          {note}
        </p>
      )}
    </section>
  );
}
