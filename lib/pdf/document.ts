import { headingOf, type ContractModel } from "@/lib/bichuuleh/compose";
import type { LetterModel } from "@/lib/gomdol/letter";
import type { ClaimModel } from "@/lib/gomdol/v2/docs";

/**
 * Бичгийн загварыг (хуудас, хэвлэлт, хуулахтай нэг эх сурвалж) PDF-ийн хэсгүүд болгоно. Дараалал нь
 * LetterDocument.tsx, ClaimDocument.tsx-тэй, зай (em = 12pt) нь globals.css-ийн «.doc-*» хэвлэлттэй ижил —
 * аль нэгийг нь өөрчилбөл энд бас өөрчилнө (tests/pdf тулгадаг). Шинэ бичиг нэмэхэд нэг хувиргагч функц нэмнэ.
 */

export type FontStyle = "regular" | "bold" | "italic";

export type PdfBlock =
  /** Дээд хэсэг: зүүн талд мөрүүд, баруун талд хүлээн авагч */
  | { kind: "head"; left: { text: string; style?: FontStyle; before?: number }[]; right: string }
  | {
      kind: "text";
      text: string;
      /** Дээд зай, em */
      before: number;
      style?: FontStyle;
      align?: "left" | "center" | "justify";
      /** Эхний мөрийн догол, em */
      indent?: number;
      /** Зүүн зай, em */
      left?: number;
      /** Жагсаалтын дугаар — зүүн зайн гадна */
      marker?: string;
      letterSpacing?: number;
      small?: boolean;
      /** Дараагийн хэсгээс салгаж, хуудасны төгсгөлд ганцааранг нь үлдээхгүй */
      keepNext?: boolean;
    }
  /** «Нэр: утга» мөр */
  | { kind: "pair"; label: string; value: string; before: number; keepNext?: boolean }
  /** Нэг мөрөнд зүүн, баруун талд (гэрээний газар, огноо) */
  | { kind: "split"; left: string; right: string; before: number }
  /** Шинэ хуудаснаас (гэрээний хавсралт) */
  | { kind: "break" }
  | { kind: "sign"; role: string; name: string; before?: number };

export interface PdfDoc {
  /** Файлын мэдээлэлд орох нэр — хувийн мэдээлэлгүй */
  title: string;
  fileName: string;
  blocks: PdfBlock[];
}

/** Файлын нэр: бичгийн төрөл, огноо. Нэр, хаяг орохгүй. Латин үсэг — аль ч төхөөрөмж, апп дээр эвдрэхгүй */
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ы: "i", э: "e", ю: "yu", я: "ya" };
/** «ЗЭЭЛИЙН ГЭРЭЭ» → «Zeeliin-geree»: хэвлэх газар, утсанд кирилл нэр эвдэрдэг */
const latin = (title: string): string => {
  const s = [...title.toLocaleLowerCase("mn")].map((c) => LATIN[c] ?? (/[a-z0-9]/.test(c) ? c : /\p{L}/u.test(c) ? "" : " ")).join("");
  const words = s.trim().split(/\s+/).filter(Boolean);
  let out = words.shift() ?? "";
  for (const w of words) if (out.length + w.length < 60) out += `-${w}`;
  return out ? out[0]!.toUpperCase() + out.slice(1) : "Bichig";
};
const fileName = (title: string, date: string) => `${latin(title)}-${date.replace(/\./g, "-")}.pdf`;

const list = (items: string[], left: number, align: "left" | "justify"): PdfBlock[] =>
  items.map((text, i) => ({ kind: "text", text, marker: `${i + 1}.`, left, align, before: i ? 0 : 0.2 }));
const paragraph = (text: string): PdfBlock => ({ kind: "text", text, indent: 2.5, align: "justify", before: 0.4 });

const titles = (title: string, subject: string): PdfBlock[] => [
  { kind: "text", text: title, style: "bold", align: "center", letterSpacing: 0.18, before: 2.5, keepNext: true },
  ...(subject ? [{ kind: "text", text: subject, style: "italic", before: 1.5, keepNext: true } as const] : []),
];

/** Биеийн эхний хэсгийн дээд зай — .doc-body-ийнхтэй нийлнэ (margin collapse) */
function body(blocks: PdfBlock[]): PdfBlock[] {
  const first = blocks[0];
  return first && "before" in first ? [{ ...first, before: Math.max(first.before ?? 0, 1) }, ...blocks.slice(1)] : blocks;
}

/** Гарын үсэг шинэ хуудсанд ганцаараа гарахгүй — өмнөх хэсэгтэйгээ хамт */
function withSignature(blocks: PdfBlock[], signature: { role: string; name: string }): PdfBlock[] {
  const last = blocks[blocks.length - 1];
  const kept = last?.kind === "text" ? [...blocks.slice(0, -1), { ...last, keepNext: true }] : blocks;
  return [...kept, { kind: "sign", ...signature }];
}

/** Шаардлага (LetterDocument.tsx) */
export function letterPdf(m: LetterModel): PdfDoc {
  return {
    title: `${m.title} ${m.date}`,
    fileName: fileName(m.title, m.date),
    blocks: withSignature(
      [
        {
          kind: "head",
          left: [
            { text: `${m.sender.role}:` },
            { text: m.sender.name, style: "bold" },
            { text: `Хаяг: ${m.sender.address}` },
            { text: `Утас: ${m.sender.phone}` },
            ...(m.sender.email ? [{ text: `И-мэйл: ${m.sender.email}` }] : []),
            { text: m.date, before: 0.75 },
          ],
          right: m.addressee,
        },
        ...titles(m.title, m.subject),
        ...body([
          ...m.paragraphs.map(paragraph),
          ...(m.demandsIntro ? [{ ...paragraph(m.demandsIntro), keepNext: true } as PdfBlock] : []),
          ...list(m.demands, 4.5, "justify"),
          ...m.closing.map(paragraph),
        ]),
        ...(m.attachments.length ? [{ kind: "text", text: "Хавсралт:", before: 1.25, keepNext: true } as const, ...list(m.attachments, 1.5, "left")] : []),
      ],
      m.signature,
    ),
  };
}

/** Нэхэмжлэл (ClaimDocument.tsx) */
export function claimPdf(m: ClaimModel): PdfDoc {
  return {
    title: `${m.title} ${m.date}`,
    fileName: fileName(m.title, m.date),
    blocks: [
      ...withSignature(
        [
          { kind: "head", left: [{ text: `${m.date}, ${m.place}`, before: 0.75 }], right: m.court },
          ...titles(m.title, m.subject),
          ...m.parties.flatMap((p): PdfBlock[] => [
            { kind: "text", text: `${p.role}:`, style: "bold", align: "justify", before: 1, keepNext: true },
            ...p.lines.map(([label, value], i): PdfBlock => ({ kind: "pair", label: `${label}:`, value, before: i ? 0 : 0.2 })),
          ]),
          ...m.sections.flatMap((s): PdfBlock[] => [
            { kind: "text", text: `${s.heading}:`, style: "bold", before: 1.1, keepNext: true },
            ...list(s.items ?? [], 2.5, "justify"),
            ...(s.paragraphs ?? []).map(paragraph),
          ]),
        ],
        m.signature,
      ),
      { kind: "text", text: "AI загвар — хуулийн зөвлөгөө биш", align: "center", small: true, before: 2.5 },
    ],
  };
}

/** Гэрээ, хавсралтууд (ContractDocument.tsx). `date` — файлын нэрэнд орох огноо, 2026.12.28 */
export function contractPdf(m: ContractModel, date: string): PdfDoc {
  const heading = (text: string, before: number): PdfBlock => ({ kind: "text", text, style: "bold", align: "center", before, keepNext: true });
  /** Гарын үсэгтэй хуудсанд заавал гэрээний заалт хамт байна — дан гарын үсэгтэй хуудсыг өөр гэрээнд хавсаргаж болохгүй */
  const lastTwo = (s: number, c: number) => s === m.sections.length - 1 && c >= m.sections[s]!.clauses.length - 2;
  return {
    title: `${m.title} ${date}`,
    fileName: fileName(m.title, date),
    blocks: [
      ...(m.head
        ? [
            ...(m.head.to ? [{ kind: "text", text: m.head.to, style: "bold", align: "center", before: 0 } as const] : []),
            ...m.head.parties.map(([label, value], i): PdfBlock => ({ kind: "pair", label: `${label}:`, value, before: i ? 0.2 : 1 })),
          ]
        : []),
      { kind: "text", text: m.title, style: "bold", align: "center", letterSpacing: 0.12, before: m.head ? 1.5 : 0, keepNext: true },
      { kind: "split", left: m.place, right: m.date, before: 1.25 },
      ...(m.preamble ? [{ ...paragraph(m.preamble), before: 1 } as PdfBlock] : []),
      ...m.sections.flatMap((s, k): PdfBlock[] => [
        ...(s.heading ? [heading(headingOf(s), 1.1)] : []),
        ...s.clauses.map((c, i): PdfBlock => (!c.no ? { ...(paragraph(c.text) as Extract<PdfBlock, { kind: "text" }>), before: i ? 0.4 : 0.6, keepNext: lastTwo(k, i) } : { kind: "text", text: c.text, marker: `${c.no}.`, left: 2.6, align: "justify", before: i ? 0.25 : 0.4, keepNext: lastTwo(k, i) })),
      ]),
      ...m.signatures.flatMap((s, i): PdfBlock[] => [
        { kind: "text", text: `${s.role.toUpperCase()}:`, style: "bold", before: i ? 1.8 : 1.4, keepNext: true },
        ...s.lines.map(([label, value], k): PdfBlock => ({ kind: "pair", label: `${label}:`, value, before: k ? 0 : 0.2, keepNext: true })),
        { kind: "sign", role: s.role, name: s.name, before: 1.4 },
      ]),
      ...m.attachments.flatMap((a): PdfBlock[] => [
        { kind: "break" },
        { kind: "text", text: `Хавсралт ${a.no}`, style: "italic", before: 0, keepNext: true },
        heading(a.title.toUpperCase(), 1),
        ...a.paragraphs.map((text, i): PdfBlock => ({ kind: "text", text, align: "justify", before: i ? 0.4 : 1 })),
        ...a.items.map((text, i): PdfBlock => ({ kind: "text", text, marker: `${i + 1}.`, left: 2.2, align: "left", before: i ? 0.2 : 0.6 })),
        ...a.signatures.map((s): PdfBlock => ({ kind: "sign", ...s })),
      ]),
    ],
  };
}
