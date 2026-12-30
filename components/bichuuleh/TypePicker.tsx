"use client";

import { CardGrid, OptionPicker, type PickCard } from "@/components/pick/OptionPicker";
import { CONTRACT_GROUPS, PAPER_OPTIONS, guessDoc, type FreeOption } from "@/lib/bichuuleh/free/options";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import type { DraftType } from "@/lib/bichuuleh/types";

/** `doc` — «Өөр гэрээ, бичиг»-ийн төрөл; null бол дараагийн алхамд асууна */
export interface Picked {
  type: DraftType;
  doc?: string | null;
  name?: string;
}

const CARDS: PickCard[] = CONTRACTS.map((c) => ({ key: c.type, label: c.label, hint: c.hint }));
/** Төрлийн нэртэй ижил сонголтод («Итгэмжлэл») тусдаа нэр хэрэггүй */
const nameOf = (o: FreeOption) => (o.label === o.doc ? "" : o.label);

/**
 * Ямар бичиг хэрэгтэй вэ: хайх буюу өөрөө бичих талбар, бэлэн загварууд, бусад түгээмэл бичиг.
 * `free` false (хуулийн сан дутуу) үед зөвхөн бэлэн загварууд.
 */
export function TypePicker({ free, type, doc, name, onPick }: { free: boolean; type: DraftType | null; doc?: string; name?: string; onPick: (p: Picked) => void }) {
  const onCard = (key: string) => onPick({ type: key as DraftType });
  if (!free) return <CardGrid cards={CARDS} chosen={type} onCard={onCard} />;
  return (
    <OptionPicker
      id="draft-name"
      intro="Хэрэгтэй гэрээ, бичгээ өөрөө бичээрэй, эсвэл доороос сонгоорой."
      placeholder="Жишээ: малчин хөлслөх гэрээ"
      action="Бичүүлэх"
      ask="Ямар гэрээ, бичиг хэрэгтэйгээ бичээрэй."
      hitsNote="Аль нь ч биш бол дээрх «Бичүүлэх» товчийг дараарай. Таны бичсэнээр бэлдэнэ."
      noneNote="Жагсаалтад ийм бичиг алга. Зүгээр ээ, «Бичүүлэх» товчийг дараад юу тохирсон, юу хэрэгтэйгээ өөрийн үгээр бичээрэй."
      cards={CARDS}
      cardsTitle="Бэлэн загвартай"
      groups={CONTRACT_GROUPS}
      groupsTitle="Бусад гэрээ, сэдвээр"
      extra={{ title: "Нэхэмжлэл, гомдол, бусад бичиг", options: PAPER_OPTIONS }}
      chosenCard={type}
      chosen={(o) => type === "free" && doc === o.doc && (name ?? "") === nameOf(o)}
      onCard={onCard}
      onOption={(o) => onPick({ type: "free", doc: o.doc, name: nameOf(o) })}
      onOwn={(said) => onPick({ type: "free", doc: guessDoc(said), name: said })}
    />
  );
}
