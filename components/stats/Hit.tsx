"use client";

import { useEffect } from "react";
import type { StatKey } from "@/lib/stats/stats";

/** Хэмжилт: өдрийн нийлбэрт л нэмнэ — cookie, IP, төхөөрөмжийн ID хадгалахгүй. Алдааг залгина. */
export function sendHit(k: StatKey): void {
  try {
    const body = JSON.stringify({ k });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/hit", body)) return;
    void fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
  } catch {
    /* хэмжилт алгасна */
  }
}

/** Хуудас нээсэн — mount бүрт нэг удаа; юу ч харуулахгүй */
export function Hit({ k }: { k: StatKey }) {
  useEffect(() => {
    sendHit(k);
  }, [k]);
  return null;
}
