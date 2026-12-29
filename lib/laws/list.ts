import { parse } from "node-html-parser";
import type { ListedLaw } from "@/lib/laws/rules";

/** legalinfo.mn-ийн хуулийн жагсаалт: ангилал 27 — «Монгол Улсын хууль», 26 — Үндсэн хууль (тусдаа) */
export const LIST_URL = "https://legalinfo.mn/mn/ajaxList/";
export const LAW_CATEGORY = "27";
export const CONSTITUTION_CATEGORY = "26";
export const lawUrl = (id: string) => `https://legalinfo.mn/mn/detail?lawId=${id}`;

export const listForm = (category: string, page: number, sortType: "asc" | "desc") =>
  new URLSearchParams({ filtercategorytypeid: category, isactive: "1", page: String(page), code: "1", sort: "title", sortType }).toString();

const day = (s: string | undefined) => /\d{4}-\d{2}-\d{2}/.exec(s ?? "")?.[0] ?? "";

/** Нэг хуудас: мөрүүд, нийт тоо */
export function parseLawList(json: string): { laws: ListedLaw[]; total: number } {
  const html = String((JSON.parse(json) as { Html?: unknown }).Html ?? "");
  const root = parse(html);
  const laws = root.querySelectorAll(".shine-huuli-content").flatMap((row): ListedLaw[] => {
    const a = row.querySelector("a.act-name");
    const id = /lawId=(\d+)/.exec(a?.getAttribute("href") ?? "")?.[1];
    const title = a?.text.replace(/&quot;/g, '"').replace(/&nbsp;|\s+/g, " ").trim();
    const cell = (name: string) => day(row.querySelector(`[data-block="${name}"]`)?.text);
    // «Хүчинтэй» тэмдэг (✓) байхгүй бол алгасна
    if (!id || !title || !row.querySelector('[data-block="inactive"] .fa-check')) return [];
    return [{ id, title, enactedAt: cell("enacteddate"), effectiveAt: cell("enforcementdate") }];
  });
  return { laws, total: Number(/Нийт\s*:?\s*(\d+)/.exec(root.text)?.[1] ?? 0) };
}

/**
 * Бүх хуудас. Сайт ижил нэртэй актуудыг хуудас дамнахдаа давтаж, заримыг нь орхидог (2026-12-29: 969-өөс 964 нь л
 * гарсан), тиймээс дутвал эсрэг дарааллаар дахин уншиж нэгтгэнэ. `complete` — нийт тоотой таарсан.
 */
export async function readLawList(post: (body: string) => Promise<string>, category: string): Promise<{ laws: ListedLaw[]; complete: boolean }> {
  const found = new Map<string, ListedLaw>();
  let total = 0;
  for (const dir of ["asc", "desc"] as const) {
    for (let page = 1; page <= 200; page++) {
      const r = parseLawList(await post(listForm(category, page, dir)));
      total = Math.max(total, r.total);
      if (!r.laws.length) break;
      const before = found.size;
      for (const l of r.laws) found.set(l.id, l);
      if (found.size >= total && total) return { laws: [...found.values()], complete: true };
      // Сүүлийн хуудаснаас цааш ижил хуудсыг давтвал зогсоно
      if (dir === "asc" && found.size === before && page * r.laws.length >= total) break;
      if (page * 20 >= total) break;
    }
  }
  return { laws: [...found.values()], complete: false };
}
