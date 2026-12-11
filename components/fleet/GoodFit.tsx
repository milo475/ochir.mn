import { Reveal } from "@/components/Reveal";

/** Хэнд тохирох вэ — өөрийн жолоочоор өдөр бүр хүргэдэг бизнес */
const kinds = ["Хүнс, ундаа", "Ус хүргэлт", "Цэцэг, бялуу", "Хоолны газар", "Эм, эрүүл мэнд", "Тавилга, цахилгаан бараа"];

export function GoodFit() {
  return (
    <section aria-labelledby="fit-title" className="container-page mt-16 sm:mt-24">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
        <Reveal>
          <h2 id="fit-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Хэнд тохирох вэ
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
            1–15 жолоочтой, өдөр бүр өөрөө хүргэдэг бизнес. Жолоочоо Messenger, утсаар удирдаж, орой нь мөнгөө тоолж суудаг бол.
          </p>
        </Reveal>
        <Reveal>
          <ul className="flex flex-wrap gap-2.5">
            {kinds.map((g) => (
              <li key={g} className="rounded-full border border-line bg-surface px-4 py-2.5 text-[15px] font-medium text-ink">
                {g}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
