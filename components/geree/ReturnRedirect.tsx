"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { tokenFor } from "./storage";

/** Wire-аас буцаж ирэхэд: cookie байхгүй бол энэ хөтчийн localStorage-оос token хайна */
export function ReturnRedirect({ id, paid }: { id: string; paid: boolean }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const t = tokenFor(id);
    if (t) location.replace(`/geree/${t}`);
    else setMissing(true);
  }, [id]);
  if (!missing) return <p className="text-[15px] text-muted">Шалгалт руу шилжиж байна…</p>;
  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-relaxed text-ink">
        {paid
          ? "Төлбөр баталгаажлаа. Тайланг харахын тулд гэрээгээ оруулсан хөтөч (утас, компьютер) дээрээ шалгалтын линкээ нээнэ үү."
          : "Энэ хөтөч дээр шалгалтын линк олдсонгүй. Гэрээгээ оруулсан хөтөч дээрээ нээнэ үү."}
      </p>
      <Link href="/geree" className="link inline-block text-[15px]">
        Гэрээ шалгах хуудас
      </Link>
    </div>
  );
}
