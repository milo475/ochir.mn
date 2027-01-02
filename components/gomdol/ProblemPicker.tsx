"use client";

import Link from "next/link";
import { useState } from "react";
import { OptionPicker } from "@/components/pick/OptionPicker";
import { typeLabel } from "@/lib/bichuuleh/catalog";
import { COMPLAINT_TYPE_HINT, COMPLAINT_TYPE_LABEL, type ComplaintType, type Door } from "@/lib/gomdol/types";
import { PAPER_PROBLEMS, PROBLEM_GROUPS, paperFor, paperHref, typeChoices, type PaperProblem, type ProblemOption } from "@/lib/gomdol/v2/options";

type Item = ProblemOption | PaperProblem;

/**
 * Ямар асуудал гарсан бэ: өөрийн үгээр, том товчоор, эсвэл бүрэн жагсаалтаас. Хоёр хаалганд ижил; сонгосныг яаж хэрэглэхийг маягт нь шийднэ.
 * `papers` — дурын бичиг бичүүлэх хэсэг нээлттэй эсэх: төр, цагдаа, гэр бүлийн асуудлыг тийш дагуулна.
 */
export function ProblemPicker({
  door,
  card,
  name,
  papers,
  cardOff,
  off,
  onCard,
  onName,
}: {
  door: Door;
  /** Одоогийн сонголт */
  card: ComplaintType | null;
  name?: string;
  papers: boolean;
  /** Одоо сонгох боломжгүй бол шалтгаан нь */
  cardOff?: (card: ComplaintType) => string | undefined;
  off?: (label: string) => string | undefined;
  onCard: (card: ComplaintType) => void;
  /** Жагсаалтаас сонгосон, эсвэл өөрөө бичсэн асуудал */
  onName: (name: string) => void;
}) {
  /** Бичсэн асуудалд нь өөр бичиг тохирч магадгүй — шийдвэрийг хүн гаргана */
  const [ask, setAsk] = useState<{ paper: PaperProblem; said: string } | null>(null);
  if (ask) {
    return (
      <div className="space-y-4 rounded-xl border border-ink bg-bg p-4 sm:p-5" role="status">
        <p className="text-[16px] font-semibold leading-snug text-ink">«{ask.said}»: танд өөр бичиг хэрэгтэй байж магадгүй</p>
        <p className="text-[15px] leading-relaxed">
          Энд нөгөө талд өгөх шаардлага, иргэний шүүхэд өгөх нэхэмжлэл бичдэг. Төр, цагдаа, гэр бүл, шүүхийн шийдвэртэй холбоотой асуудалд ихэвчлэн «{typeLabel(ask.paper.paper)}» хэрэгтэй.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link href={paperHref(ask.paper, ask.said)} className="btn-primary">
            «{typeLabel(ask.paper.paper)}» бичүүлэх
          </Link>
          <button type="button" className="btn-ghost" onClick={() => onName(ask.said)}>
            Үгүй, энд үргэлжлүүлэх
          </button>
          <button type="button" className="link min-h-[44px] px-2 text-[15px]" onClick={() => setAsk(null)}>
            Буцах
          </button>
        </div>
      </div>
    );
  }
  return (
    <OptionPicker<Item>
      id="problem-name"
      intro="Ямар ч асуудлаар бичүүлж болно. Товчхон өөрөө бичээрэй, эсвэл доороос сонгоорой."
      placeholder="Жишээ: дээд айлаас ус алдсан"
      action="Эхлэх"
      ask="Ямар асуудал гарснаа товч бичээрэй."
      hitsNote="Аль нь ч биш бол дээрх «Эхлэх» товчийг дараарай. Таны бичсэнээр үргэлжлүүлнэ."
      noneNote="Жагсаалтад ийм асуудал алга. Зүгээр ээ, «Эхлэх» товчийг дараад юу болсноо өөрийн үгээр ярьж бичээрэй."
      cards={typeChoices(door).map((t) => ({ key: t, label: COMPLAINT_TYPE_LABEL[t], hint: COMPLAINT_TYPE_HINT[t], off: cardOff?.(t) }))}
      cardsTitle="Түгээмэл"
      groups={PROBLEM_GROUPS.map((g) => ({ title: g.title, options: g.options.map((o) => ({ ...o, off: off?.(o.label) })) }))}
      groupsTitle="Бүх асуудал, сэдвээр"
      extra={
        papers
          ? {
              title: "Төр, цагдаа, гэр бүл, шүүх",
              note: "Эдгээрт өөр бичиг хэрэгтэй тул «Гэрээ, бичиг бичүүлэх» хэсэг нээгдэнэ.",
              options: PAPER_PROBLEMS,
            }
          : undefined
      }
      href={(x) => ("paper" in x ? paperHref(x, x.label) : null)}
      chosenCard={name ? null : card}
      chosen={(x) => x.label === name}
      onCard={(k) => onCard(k as ComplaintType)}
      onOption={(x) => onName(x.label)}
      onOwn={(said) => {
        const paper = papers ? paperFor(said) : null;
        if (paper) setAsk({ paper, said });
        else onName(said);
      }}
    />
  );
}
