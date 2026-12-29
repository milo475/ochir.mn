import { HISTORY } from "@/lib/chat/types";
import type { Past } from "@/lib/chat/ai";

export const str = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").trim() : "");

/** Бүртгэлгүй хүний яриа серверт хадгалагдахгүй тул өмнөхийг нь хөтөч нь илгээнэ */
export function history(v: unknown): Past[] {
  if (!Array.isArray(v)) return [];
  return v.slice(-HISTORY).flatMap((x: unknown) => {
    const p = x as { question?: unknown; answer?: unknown } | null;
    const [question, answer] = [str(p?.question), str(p?.answer)];
    return question && answer ? [{ question, answer }] : [];
  });
}
