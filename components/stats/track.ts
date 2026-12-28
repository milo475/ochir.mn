"use client";

import { useEffect, useState } from "react";
import type { StatEvent } from "@/lib/stats/events";
import { createStepTracker } from "@/lib/stats/step-tracker";
import type { StatPage, StatService } from "@/lib/stats/stats";
import type { StatSource } from "@/lib/stats/visitor";

/**
 * Хэмжилт хөтөч талд. Хаана явж байгааг зөвхөн энэ цонхны санах ойд (хувьсагчид) барина: cookie, localStorage,
 * дугаар үүсгэхгүй, цонхоо хаахад арилна. Серверт зөвхөн lib/stats/events.ts-ийн үйлдлүүд очно.
 */
export function sendStat(e: StatEvent): void {
  try {
    const body = JSON.stringify(e);
    if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/hit", body)) return;
    void fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
  } catch {
    /* хэмжилт алгасна */
  }
}

/** Энэ цонхны зочлолт: одоогийн хуудас, анх хаанаас ирсэн */
export const visit: { page: StatPage | null; source: StatSource | null } = { page: null, source: null };

/** Маягт эхэлсэн — сонгосон төрөл, эх сурвалжтай нь */
export function trackStart(v: StatService, type: string | null): void {
  // Төрөлтэй линкээр шууд орвол маягт Hit-ээс түрүүлж ажилладаг — эх сурвалж тогтсоны дараа илгээнэ
  queueMicrotask(() => sendStat({ t: "start", v, ...(type ? { y: type } : {}), ...(visit.source ? { s: visit.source } : {}) }));
}

/** Маягтаа илгээгээд төлбөр, бичгийн хуудас руу явж байна (тэр хуудас өмнөх хуудсаа мэдэхгүй: no-referrer) */
export function trackSubmitted(f: StatPage, p: StatPage): void {
  visit.page = p;
  sendStat({ t: "go", f, p });
}

/**
 * Маягтын алхмын тоо (дүрэм нь lib/stats/step-tracker.ts). `step` — одоогийн алхам, `at` — дугаар нь, `on` — ноорог
 * сэргээж дуустал false, `resumed` — хадгалсан ноорогоос үргэлжилсэн.
 */
export function useFormSteps(v: StatService, step: string, at: number, on: boolean, resumed = false) {
  const [tracker] = useState(() => createStepTracker(v, sendStat));

  useEffect(() => {
    if (on) tracker.move(step, at, resumed);
  }, [tracker, step, at, on, resumed]);

  return {
    block: (id: string) => {
      if (on) tracker.block(id);
    },
    finish: () => {
      if (on) tracker.finish(step);
    },
  };
}
