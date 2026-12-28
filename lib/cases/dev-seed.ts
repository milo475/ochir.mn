import type { CourtDecision, Outcome } from "@/lib/cases/types";

/** Локал хуурамч орчны (GEREE_STORE=memory) зохиомол шийдвэрүүд — дэлгэц шалгахад. Линк нь бодит хуудас руу заахгүй */
export function devCases(): CourtDecision[] {
  const outcomes: Outcome[] = ["granted", "partial", "dismissed", "settled", "granted", "admitted", "partial", "withdrawn"];
  const kinds: { type: number; laws: string[]; tags: string[] }[] = [
    { type: 1, laws: ["IH-243.1", "IH-254.1"], tags: ["defect", "refund"] },
    { type: 7, laws: ["IH-318.1", "IH-302.1"], tags: ["deposit", "rent", "vacate"] },
    { type: 53, laws: ["HT-127.1", "HT-158.2.2"], tags: ["reinstate", "wages"] },
    { type: 11, laws: ["IH-343.1", "IH-352.2.1"], tags: ["late", "delivery"] },
    { type: 4, laws: ["IH-281.1", "IH-282.1"], tags: ["interest"] },
    { type: 19, laws: ["IH-431.1"], tags: ["accident", "payout"] },
  ];
  return kinds.flatMap((k, i) =>
    Array.from({ length: 40 }, (_, n): CourtDecision => {
      const outcome = outcomes[n % outcomes.length]!;
      return {
        id: 900000 + i * 100 + n,
        types: [k.type],
        court: n % 2 ? "Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх" : "Дархан-Уул аймаг дахь сум дундын иргэний хэргийн анхан шатны шүүх",
        number: `192/ШШ2026/${String(1000 + n)}`,
        date: `2026-${String((n % 11) + 1).padStart(2, "0")}-${String((n % 27) + 1).padStart(2, "0")}`,
        outcome,
        awardedMnt: outcome === "granted" || outcome === "partial" ? 450000 + n * 35000 : null,
        rejectedMnt: outcome === "partial" ? 120000 + n * 1000 : null,
        laws: n % 3 ? k.laws : k.laws.slice(0, 1),
        tags: n % 2 ? k.tags : k.tags.slice(0, 1),
        appealed: n % 4 === 1,
      };
    }),
  );
}
