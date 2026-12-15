import { ordinalSuffix } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import type { ComplaintResult } from "@/lib/gomdol/types";

/**
 * Гомдлын эцсийн текст (хөтөч, тест хоёул). Хуулийн нэр, зүйл, хэсгийн дугаарыг КОД бичнэ —
 * AI-ийн өгүүлбэрт дугаар байхгүй (verify.ts шалгана). Нэр, утас зөвхөн хөтөч дээр орлуулагдана.
 */

export interface Sender {
  name: string;
  phone: string;
  /** Хаяг эсвэл и-мэйл — заавал биш */
  contact: string;
}

export const PLACEHOLDER = { name: "[Таны овог нэр]", phone: "[Утасны дугаар]" } as const;

/** «Иргэний хууль» → «Иргэний хуулийн» */
export function lawGenitive(title: string): string {
  if (/хууль$/u.test(title)) return title.replace(/хууль$/u, "хуулийн");
  if (/тогтоол$/u.test(title)) return title.replace(/тогтоол$/u, "тогтоолын");
  return title;
}

/** «Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д» эсвэл «… 104 дүгээр зүйлд» */
export function citationLead(law: Pick<VerifiedLawRef, "lawTitle" | "articleNumber">, paragraph: string): string {
  const article = `${law.articleNumber} ${ordinalSuffix(law.articleNumber)} зүйл`;
  return paragraph ? `${lawGenitive(law.lawTitle)} ${article}ийн ${paragraph}-д` : `${lawGenitive(law.lawTitle)} ${article}д`;
}

/** «2026 оны 12 дугаар сарын 15» (Улаанбаатарын цагаар) */
export function dateMn(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const month = String(Number(get("month")));
  return `${get("year")} оны ${month} ${ordinalSuffix(month)} сарын ${Number(get("day"))}`;
}

export function renderLetter(r: ComplaintResult, sender: Sender, date: Date): string {
  const name = sender.name.trim() || PLACEHOLDER.name;
  const lines: string[] = [r.addressee, "", `Илгээгч: ${name}`, `Утас: ${sender.phone.trim() || PLACEHOLDER.phone}`];
  if (sender.contact.trim()) lines.push(`Хаяг, и-мэйл: ${sender.contact.trim()}`);
  lines.push("", r.docTitle);
  if (r.subject) lines.push(r.subject);
  lines.push("");
  for (const p of r.facts) lines.push(p, "");
  for (const l of r.legal) lines.push(`${citationLead(l.law, l.paragraph)} «${l.quote}» гэж заасан. ${l.claim}`.trim(), "");
  if (r.demands.length) {
    lines.push("Иймд дараах шаардлагыг тавьж байна:");
    r.demands.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    lines.push("");
  }
  lines.push(`Хариуг ${r.deadlineDays} хоногийн дотор бичгээр өгнө үү.`);
  if (r.escalation.length) lines.push("Шаардлагыг хүлээн авахгүй эсвэл хариу өгөхгүй бол хуульд заасан журмаар холбогдох байгууллагад хандах болно.");
  lines.push("");
  if (r.attachments.length) {
    lines.push("Хавсралт:");
    r.attachments.forEach((a, i) => lines.push(`${i + 1}. ${a}`));
    lines.push("");
  }
  lines.push(`${r.docTitle === "ШААРДЛАГА" ? "Шаардлага" : "Гомдол"} гаргасан: ................ /${name}/`, dateMn(date));
  // «450 000» мөрийн төгсгөлд «450 / 000» болж тасрахгүй — мянгатын бүлгийн хоорондох зайг тасрахгүй зай болгоно
  return lines.join("\n").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0");
}
