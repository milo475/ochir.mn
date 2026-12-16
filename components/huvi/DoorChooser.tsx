"use client";

import Link from "next/link";
import { useState } from "react";

const ANSWERS = [
  { label: "Тийм, гарын үсэг зурсан", href: "/margaan", door: "«Гэрээ хийсэн»" },
  { label: "Үгүй, одоо зурах гэж байна", href: "/geree", door: "«Гэрээ хийх гэж байна»" },
  { label: "Бичгээр гэрээ байхгүй", href: "/gomdol", door: "«Гэрээ хийгээгүй»" },
] as const;

/** «Мэдэхгүй байна» — нэг асуултаар хаалгаа олно */
export function DoorChooser() {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<(typeof ANSWERS)[number] | null>(null);
  if (!open) {
    return (
      <button type="button" className="btn-ghost" onClick={() => setOpen(true)} aria-expanded={false}>
        Аль нь болохоо мэдэхгүй байна
      </button>
    );
  }
  return (
    <div className="card max-w-2xl space-y-4 p-5 sm:p-6" role="group" aria-labelledby="chooser-q">
      <p id="chooser-q" className="text-lg font-bold leading-snug text-ink">
        Энэ асуудлаар нөгөө талтайгаа бичгээр гэрээ байгуулсан уу?
      </p>
      <div className="flex flex-wrap gap-2">
        {ANSWERS.map((a) => (
          <button
            key={a.href}
            type="button"
            aria-pressed={pick?.href === a.href}
            onClick={() => setPick(a)}
            className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${pick?.href === a.href ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
          >
            {a.label}
          </button>
        ))}
      </div>
      {pick && (
        <p className="text-[15px] leading-relaxed" role="status">
          Танд {pick.door} хэсэг тохирно.{" "}
          <Link href={pick.href} className="link font-semibold">
            Эхлэх
          </Link>
        </p>
      )}
    </div>
  );
}
