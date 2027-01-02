import { describe, expect, it } from "vitest";
import { refsOf } from "@/lib/laws/cited";
import { allCites, everyUse } from "./uses";

const PARTS = 6;

/**
 * Санамсаргүй бөглөлтүүдээс гарсан эшлэл бүр бүртгэлтэй эсэх (scripts/laws-cited.ts ажиллуулаагүй бол энд унана).
 * Бүх төрлийг бөглөхөд минут гаруй болдог тул файл бүр зургааны нэгийг нь шалгана: файлууд зэрэг ажиллана.
 */
export function citedPart(n: number): void {
  describe(`хадгалсан эх бичвэр, ${n + 1}/${PARTS}`, () => {
    it("санамсаргүй бөглөлтүүдээс гарсан эшлэл бүр бүртгэлтэй", () => {
      const names = everyUse().filter((_, i) => i % PARTS === n);
      expect(names.length).toBeGreaterThan(5);
      const found = allCites(names, 4);
      for (const use of names) {
        const known = refsOf(use);
        expect(known, use).not.toBeNull();
        expect((found[use] ?? []).filter((r) => !known!.includes(r)), use).toEqual([]);
      }
    }, 120_000);
  });
}
