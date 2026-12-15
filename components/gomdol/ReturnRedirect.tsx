"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { tokenFor } from "./storage";

/** Wire-аас буцаж ирэхэд: cookie байхгүй бол энэ хөтчийн localStorage-оос token хайна */
export function ReturnRedirect({ id, paid }: { id: string; paid: boolean }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const t = tokenFor(id);
    if (t) location.replace(`/gomdol/${t}`);
    else setMissing(true);
  }, [id]);
  if (!missing) return <p className="text-[15px] text-muted">Гомдол руу шилжиж байна…</p>;
  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-relaxed text-ink">
        {paid
          ? "Төлбөр баталгаажлаа. Гомдлоо харахын тулд мэдээллээ оруулсан хөтөч (утас, компьютер) дээрээ линкээ нээнэ үү."
          : "Энэ хөтөч дээр гомдлын линк олдсонгүй. Мэдээллээ оруулсан хөтөч дээрээ нээнэ үү."}
      </p>
      <Link href="/gomdol" className="link inline-block text-[15px]">
        Гомдол бичих хуудас
      </Link>
    </div>
  );
}
