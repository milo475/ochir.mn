"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { arrival } from "@/lib/stats/arrival";
import { DEPTH_PAGES, DEPTHS, statPage, type StatPage } from "@/lib/stats/stats";
import { contactOf } from "@/lib/stats/visitor";
import { sendStat, visit } from "./track";

/** Хуудас нээгдээд байрандаа орох хүртэл (шинэ хуудас дээрээсээ эхэлнэ) гүнийг хэмжихгүй */
const SETTLE_MS = 1000;

/** Бүх нийтийн хуудсанд нэг удаа (app/layout.tsx): нээсэн хуудас, гүйлгэсэн гүн, чат/утас дарсан, асуулт нээсэн */
export function Hit() {
  const pathname = usePathname();

  useEffect(() => {
    const page = statPage(pathname);
    if (!page) return;
    if (visit.page !== page) {
      if (visit.page) sendStat({ t: "view", p: page, f: visit.page });
      else {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        const a = arrival({ page, referrer: document.referrer, search: location.search, origin: location.origin, navigation: nav?.type ?? "navigate", historyLength: history.length });
        if ("source" in a) visit.source = a.source;
        sendStat({ t: "view", p: page, ...("source" in a ? { s: a.source } : { f: a.from }) });
      }
      visit.page = page;
    }
    return (DEPTH_PAGES as readonly StatPage[]).includes(page) ? watchDepth(page) : undefined;
  }, [pathname]);

  useEffect(() => {
    const asked = new Set<string>();
    const click = (e: MouseEvent) => {
      const href = e.target instanceof Element && e.target.closest("a[href]")?.getAttribute("href");
      const c = href && contactOf(href);
      if (c && visit.page) sendStat({ t: "contact", c, p: visit.page });
    };
    const toggle = (e: Event) => {
      const d = e.target;
      const q = d instanceof HTMLDetailsElement && d.open && d.dataset.faq;
      if (!q || asked.has(q)) return;
      asked.add(q);
      sendStat({ t: "faq", q });
    };
    document.addEventListener("click", click, true);
    // toggle дээш дамждаггүй тул барьж авах үе шатанд
    document.addEventListener("toggle", toggle, true);
    return () => {
      document.removeEventListener("click", click, true);
      document.removeEventListener("toggle", toggle, true);
    };
  }, []);

  return null;
}

/** Үндсэн агуулгын (толгой, хөлгүй) хэдэн хувь дэлгэцэнд харагдсаныг 25/50/75/100-аар нэг нэг удаа */
function watchDepth(page: StatPage): () => void {
  const sent = new Set<number>();
  let waiting: number[] = [];
  let frame = 0;
  let timer = 0;
  const flush = () => {
    window.clearTimeout(timer);
    timer = 0;
    if (waiting.length) sendStat({ t: "depth", p: page, d: waiting });
    waiting = [];
  };
  const measure = () => {
    frame = 0;
    const main = document.getElementById("main")?.getBoundingClientRect();
    if (!main?.height) return;
    const seen = ((window.innerHeight - main.top) / main.height) * 100;
    // 98%: доод ирмэгийн зай, бутархай пикселээс болж 100-д хүрэхгүй үлдэхгүй
    for (const d of DEPTHS) {
      if (seen < Math.min(d, 98) || sent.has(d)) continue;
      sent.add(d);
      waiting.push(d);
    }
    if (waiting.length && !timer) timer = window.setTimeout(flush, 800);
  };
  const scroll = () => {
    if (!frame) frame = requestAnimationFrame(measure);
  };
  const start = window.setTimeout(() => {
    measure();
    window.addEventListener("scroll", scroll, { passive: true });
  }, SETTLE_MS);
  window.addEventListener("pagehide", flush);
  return () => {
    window.clearTimeout(start);
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", scroll);
    window.removeEventListener("pagehide", flush);
    flush();
  };
}
