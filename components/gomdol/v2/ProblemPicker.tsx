"use client";

import Link from "next/link";
import { useState } from "react";
import { OptionPicker } from "@/components/pick/OptionPicker";
import { COMPLAINT_TYPE_HINT, COMPLAINT_TYPE_LABEL, type ComplaintType, type Door } from "@/lib/gomdol/types";
import { PAPER_PROBLEMS, paperFor, paperHref, problemGroups, problemTypeOf, type PaperProblem, type ProblemOption } from "@/lib/gomdol/v2/options";
import { typeChoices } from "@/lib/gomdol/v2/steps";

type Item = ProblemOption | PaperProblem;

/**
 * Ямар асуудал гарсан бэ: өөрийн үгээр, түгээмэл төрлөөр, эсвэл бүрэн жагсаалтаас.
 * `papers` — дурын бичиг бичүүлэх хэсэг нээлттэй эсэх: төр, цагдаа, гэр бүлийн асуудлыг тийш дагуулна.
 */
export function ProblemPicker({ door, type, name, papers, onPick }: { door: Door; type: ComplaintType | null; name?: string; papers: boolean; onPick: (type: ComplaintType, name?: string) => void }) {
  /** Бичсэн асуудалд нь өөр бичиг тохирч магадгүй — шийдвэрийг хүн гаргана */
  const [ask, setAsk] = useState<{ paper: PaperProblem; said: string } | null>(null);
  if (ask) {
    return (
      <div className="space-y-4 rounded-xl border border-ink bg-bg p-4 sm:p-5" role="status">
        <p className="text-[16px] font-semibold leading-snug text-ink">«{ask.said}»: танд өөр бичиг хэрэгтэй байж магадгүй</p>
        <p className="text-[15px] leading-relaxed">
          Энд нөгөө талд өгөх шаардлага, иргэний шүүхэд өгөх нэхэмжлэл бичдэг. Төр, цагдаа, гэр бүл, шүүхийн шийдвэртэй холбоотой асуудалд ихэвчлэн «{ask.paper.doc}» хэрэгтэй.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link href={paperHref(ask.paper, ask.said)} className="btn-primary">
            «{ask.paper.doc}» бичүүлэх
          </Link>
          <button type="button" className="btn-ghost" onClick={() => onPick(problemTypeOf(ask.said, door), ask.said)}>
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
      noneNote="Жагсаалтад ийм асуудал алга. Зүгээр ээ, «Эхлэх» товчийг дараад юу болсноо өөрийн үгээр ярьж бичээрэй. AI холбогдох хуулийг нь өөрөө олно."
      cards={typeChoices(door)
        .filter((t) => t !== "other")
        .map((t) => ({ key: t, label: COMPLAINT_TYPE_LABEL[t], hint: COMPLAINT_TYPE_HINT[t] }))}
      cardsTitle="Түгээмэл"
      groups={problemGroups(door)}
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
      href={(x) => ("doc" in x ? paperHref(x, x.label) : null)}
      chosenCard={name ? null : type}
      chosen={(x) => x.label === name}
      onCard={(k) => onPick(k as ComplaintType)}
      onOption={(x) => "type" in x && onPick(x.type, x.label)}
      onOwn={(said) => {
        const paper = papers ? paperFor(said) : null;
        if (paper) setAsk({ paper, said });
        else onPick(problemTypeOf(said, door), said);
      }}
    />
  );
}
