"use client";

import { OptionPicker, type PickCard } from "@/components/pick/OptionPicker";
import { CONTRACT_GROUPS, LABELS, PAPER_OPTIONS, POPULAR, guessType, similar, typeLabel, type CatalogItem } from "@/lib/bichuuleh/catalog";
import type { Preset } from "@/lib/bichuuleh/start";
import { closedNote } from "@/lib/bichuuleh/text";
import type { DraftType } from "@/lib/bichuuleh/types";
import { loose } from "@/lib/pick";

/** Одоо захиалж болохгүй төрөл. `from` — үндэслэл болсон хууль нь мөрдөж эхлэх өдөр; null бол хуулийн өөрчлөлтийг шалгаж байгаа */
export interface Closed {
  type: DraftType;
  /** Зөвхөн энэ маргаан нь зогссон (`about` асуултын хариулт) */
  about?: string;
  from: string | null;
}

/** Төрлийнхөө нэртэй ижил сонголтод тусдаа нэр хэрэггүй */
const preset = (o: CatalogItem): Preset => ({ type: o.type, ...(o.label === typeLabel(o.type) ? {} : { name: o.label }), ...(o.answers ? { answers: o.answers } : {}) });

/** Ямар бичиг хэрэгтэй вэ: хайх буюу өөрөө бичих талбар, түгээмэл гэрээ, сэдвээр бүлэглэсэн бүх гэрээ, бичиг */
export function TypePicker({ type, name, closed = [], onPick }: { type: DraftType | null; name?: string; closed?: readonly Closed[]; onPick: (p: Preset) => void }) {
  const off = new Map(closed.filter((c) => !c.about).map((c) => [c.type, closedNote(c.from)]));
  const shut = <T extends CatalogItem>(o: T): T => (off.has(o.type) ? { ...o, off: off.get(o.type) } : o);
  const cards: PickCard[] = POPULAR.map((t) => ({ key: t, ...LABELS[t], off: off.get(t) }));
  const own = (said: string) => {
    const same = similar(said).find((o) => loose(o.label) === loose(said));
    onPick(same ? preset(same) : { type: guessType(said), name: said });
  };
  return (
    <OptionPicker
      id="draft-name"
      intro="Хэрэгтэй гэрээ, бичгээ өөрөө бичээрэй, эсвэл доороос сонгоорой."
      placeholder="Жишээ: малчин хөлслөх гэрээ"
      action="Бичүүлэх"
      ask="Ямар гэрээ, бичиг хэрэгтэйгээ бичээрэй."
      hitsNote="Аль нь ч биш бол дээрх «Бичүүлэх» товчийг дараад нөхцөлөө өөрийн үгээр бичээрэй."
      noneNote="Жагсаалтад ийм бичиг алга. Зүгээр ээ, «Бичүүлэх» товчийг дараад юу тохирсон, юу хэрэгтэйгээ өөрийн үгээр бичээрэй."
      cards={cards}
      cardsTitle="Хамгийн их хэрэглэдэг"
      groups={CONTRACT_GROUPS.map((g) => ({ title: g.title, options: g.options.map(shut) }))}
      groupsTitle="Бүх гэрээ, сэдвээр"
      extra={{ title: "Нэхэмжлэл, гомдол, бусад бичиг", options: PAPER_OPTIONS.map(shut) }}
      chosenCard={name ? null : type}
      chosen={(o) => type === o.type && (name ?? typeLabel(o.type)) === o.label}
      onCard={(key) => onPick({ type: key as DraftType })}
      onOption={(o) => onPick(preset(o))}
      onOwn={own}
    />
  );
}
