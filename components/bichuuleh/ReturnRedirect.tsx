"use client";

import { useEffect, useState } from "react";
import { LostLink } from "../LostLink";
import { linkWorks } from "../link-works";
import { tokenFor } from "./storage";

/** Wire-аас буцаж ирэхэд: cookie байхгүй бол энэ хөтчийн localStorage-оос token хайна. Олдохгүй, солигдсон бол хаана хандахыг хэлнэ */
export function ReturnRedirect({ id, orderNo, paid }: { id: string; orderNo: string; paid: boolean }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let left = false;
    void (async () => {
      const t = tokenFor(id);
      const ok = !!t && (await linkWorks(`/api/bichuuleh/${t}`));
      if (left) return;
      if (ok) location.replace(`/geree-bichuuleh/${t}`);
      else setMissing(true);
    })();
    return () => {
      left = true;
    };
  }, [id]);
  if (!missing) return <p className="text-[15px] text-muted">Гэрээ рүү шилжиж байна…</p>;
  return <LostLink orderNo={orderNo} paid={paid} />;
}
