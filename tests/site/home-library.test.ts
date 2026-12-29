import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { LawLibrary } from "@/components/home/LawLibrary";
import { countLibrary, libraryFacts } from "@/lib/home/library";
import type { LibraryLaw } from "@/lib/laws/library";

const laws = (n: number, articles = 35): LibraryLaw[] => Array.from({ length: n }, (_, i) => ({ code: `L${i + 1}`, title: "Х", articles }));
const text = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\u00a0/g, " ").replace(/\s+/g, " ");

describe("нүүр: хуулийн сангийн тоо", () => {
  it("зүйлийн тоог мянгаар доош тоймлоно, хэзээ ч ихэсгэхгүй", () => {
    expect(countLibrary(laws(375))).toEqual({ laws: 375, articles: 13_000 });
    expect(countLibrary(laws(400, 30))).toEqual({ laws: 400, articles: 12_000 });
  });

  it("сан дүүрээгүй, зүйлгүй бол гаргахгүй", () => {
    expect(countLibrary(laws(299))).toBeNull();
    expect(countLibrary(laws(375, 0))).toBeNull();
  });

  it("сан алдвал, удвал нүүр тоогүй нээгдэнэ", async () => {
    expect(await libraryFacts(() => Promise.reject(new Error("db")))).toBeNull();
    vi.useFakeTimers();
    const slow = libraryFacts(() => new Promise(() => undefined));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await slow).toBeNull();
    vi.useRealTimers();
    expect(renderToStaticMarkup(await HomePage())).not.toContain('id="huuliin-san"');
  });

  it("тоо, эх сурвалж, чатын холбоос; чат хаалттай бол холбоосгүй", () => {
    const html = (chat: boolean) => renderToStaticMarkup(createElement(LawLibrary, { facts: { laws: 375, articles: 13_000 }, chat }));
    for (const x of ["375 хууль, тогтоол", "13 000 гаруй хуулийн зүйл", "legalinfo.mn"]) expect(text(html(true))).toContain(x);
    expect(html(true)).toContain('href="/chat"');
    expect(html(false)).not.toContain('href="/chat"');
  });
});
