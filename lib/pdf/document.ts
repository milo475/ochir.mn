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
  | { kind: "pair"; label: string; value: string; before: number }
  | { kind: "sign"; role: string; name: string };

export interface PdfDoc {
  /** Файлын мэдээлэлд орох нэр — хувийн мэдээлэлгүй */
  title: string;
  fileName: string;
  blocks: PdfBlock[];
}

/** Файлын нэр: бичгийн төрөл, огноо. Нэр, хаяг орохгүй. Латин үсэг — аль ч төхөөрөмж, апп дээр эвдрэхгүй */
const FILE_NAME: Record<string, string> = { ШААРДЛАГА: "Shaardlaga", ГОМДОЛ: "Gomdol", НЭХЭМЖЛЭЛ: "Nehemjlel", ӨРГӨДӨЛ: "Urgudul" };
const fileName = (title: string, date: string) => `${FILE_NAME[title] ?? "Bichig"}-${date.replace(/\./g, "-")}.pdf`;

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
  return first && "before" in first ? [{ ...first, before: Math.max(first.before, 1) }, ...blocks.slice(1)] : blocks;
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
