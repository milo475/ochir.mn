import { atNumber, ordinalSuffix } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { fullQuote } from "@/lib/gomdol/quote";
import type { ComplaintResult } from "@/lib/gomdol/types";

/**
 * Гомдлын эцсийн текст (хөтөч, тест хоёул). Хуулийн нэр, зүйл, хэсгийн дугаарыг КОД бичнэ —
 * AI-ийн өгүүлбэрт дугаар байхгүй (verify.ts шалгана). Нэр, утас зөвхөн хөтөч дээр орлуулагдана.
 */

/**
 * Гомдол гаргагч. Өргөдөл, гомдлыг шийдвэрлэх тухай хуулийн 10.1: «овог, нэр оршин суугаа газрын буюу
 * шуудангийн хаягаа бичиж, гарын үсгээ зурна» — эдгээргүй бол 14.2-оор буцаана. Утас, и-мэйл — холбоо барихад.
 */
export interface Sender {
  name: string;
  address: string;
  phone: string;
  /** Заавал биш */
  email: string;
}

export const PLACEHOLDER = { name: "[Таны овог нэр]", address: "[Оршин суугаа хаяг]", phone: "[Утасны дугаар]" } as const;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Хөтөчид хадгалсан утгыг унших; хуучин хувилбарын «contact» (хаяг эсвэл и-мэйл) нь хаяг болно */
export function parseSender(raw: unknown): Sender {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { name: str(v.name), address: str(v.address) || str(v.contact), phone: str(v.phone), email: str(v.email) };
}

/** «Иргэний хууль» → «Иргэний хуулийн» */
export function lawGenitive(title: string): string {
  if (/хууль$/u.test(title)) return title.replace(/хууль$/u, "хуулийн");
  if (/тогтоол$/u.test(title)) return title.replace(/тогтоол$/u, "тогтоолын");
  return title;
}

/** «Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д» эсвэл «… 104 дүгээр зүйлд» */
export function citationLead(law: Pick<VerifiedLawRef, "lawTitle" | "articleNumber">, paragraph: string): string {
  const article = `${law.articleNumber} ${ordinalSuffix(law.articleNumber)} зүйл`;
  return paragraph ? `${lawGenitive(law.lawTitle)} ${article}ийн ${atNumber(paragraph)}` : `${lawGenitive(law.lawTitle)} ${article}д`;
}

/** «2026 оны 12 дугаар сарын 15» (Улаанбаатарын цагаар) */
export function dateMn(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const month = String(Number(get("month")));
  return `${get("year")} оны ${month} ${ordinalSuffix(month)} сарын ${Number(get("day"))}`;
}

/**
 * Албан бичгийн огноо: он.сар.өдөр, араб тоогоор — «2026.12.15» (Төрийн албан хэрэг хөтлөх үндсэн заавар),
 * Улаанбаатарын цагаар.
 */
export function dateDots(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}.${get("month")}.${get("day")}`;
}

/** Гомдлын албан бичиг — бүрдэл бүр өөрийн байрлалд (харах, хэвлэх, хуулах гурвуулаа үүнийг ашиглана) */
export interface LetterModel {
  /** Хүлээн авагч — баруун дээд */
  addressee: string;
  /** Гаргагч — зүүн дээд (байгууллагын хэвлэмэл хуудасны оронд) */
  sender: { role: string; name: string; address: string; phone: string; email: string };
  /** Огноо — гаргагчийн доор */
  date: string;
  /** Баримтын нэр — голлож, том үсгээр */
  title: string;
  /** Тэргүү — бичвэрийн өмнө, зүүн талд («…тухай») */
  subject: string;
  paragraphs: string[];
  demandsIntro: string | null;
  demands: string[];
  closing: string[];
  /** Хавсралтын тэмдэглэл — бичвэрийн дараа */
  attachments: string[];
  /** Гарын үсэг: «Гомдол гаргасан», гарын үсэг, тайлал */
  signature: { role: string; name: string };
}

/** «450 000» мөрийн төгсгөлд «450 / 000» болж тасрахгүй — мянгатын бүлгийн хоорондох зайг тасрахгүй зай болгоно */
const nb = (t: string) => t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0");

export function letterModel(r: ComplaintResult, sender: Sender, date: Date): LetterModel {
  const isDemand = r.docTitle === "ШААРДЛАГА";
  const name = sender.name.trim() || PLACEHOLDER.name;
  return {
    addressee: nb(r.addressee),
    sender: {
      role: isDemand ? "Шаардлага гаргагч" : "Гомдол гаргагч",
      name,
      address: sender.address.trim() || PLACEHOLDER.address,
      phone: sender.phone.trim() || PLACEHOLDER.phone,
      email: sender.email.trim(),
    },
    date: dateDots(date),
    title: r.docTitle,
    subject: nb(r.subject),
    paragraphs: [...r.facts, ...r.legal.map((l) => `${citationLead(l.law, l.paragraph)} «${fullQuote(l)}» гэж заасан. ${l.claim}`.trim())].map(nb),
    demandsIntro: r.demands.length ? "Иймд дараах шаардлагыг тавьж байна:" : null,
    demands: r.demands.map(nb),
    closing: [
      `Хариуг ${r.deadlineDays} хоногийн дотор бичгээр өгнө үү.`,
      ...(r.escalation.length ? ["Шаардлагыг хүлээн авахгүй эсвэл хариу өгөхгүй бол хуульд заасан журмаар холбогдох байгууллагад хандах болно."] : []),
    ],
    attachments: r.attachments.map(nb),
    signature: { role: isDemand ? "Шаардлага гаргасан" : "Гомдол гаргасан", name },
  };
}

/** Хуулах, имэйлд буулгах текст — албан бичгийн бүрдлийн дарааллаар */
export function renderLetter(r: ComplaintResult, sender: Sender, date: Date): string {
  return renderLetterModel(letterModel(r, sender, date));
}

/** Албан бичгийн загварыг (шаардлага, гомдол, гэрээний санал) текст болгоно */
export function renderLetterModel(m: LetterModel): string {
  const lines: string[] = [m.addressee, "", `${m.sender.role}: ${m.sender.name}`, `Хаяг: ${m.sender.address}`, `Утас: ${m.sender.phone}`];
  if (m.sender.email) lines.push(`И-мэйл: ${m.sender.email}`);
  lines.push(m.date, "", m.title);
  if (m.subject) lines.push(m.subject);
  lines.push("");
  for (const p of m.paragraphs) lines.push(p, "");
  if (m.demandsIntro) {
    lines.push(m.demandsIntro);
    m.demands.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    lines.push("");
  }
  lines.push(...m.closing, "");
  if (m.attachments.length) {
    lines.push("Хавсралт:");
    m.attachments.forEach((a, i) => lines.push(`${i + 1}. ${a}`));
    lines.push("");
  }
  lines.push(`${m.signature.role}: ................ /${m.signature.name}/`);
  return lines.join("\n");
}
