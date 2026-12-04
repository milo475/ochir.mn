import { Reveal } from "@/components/Reveal";

/** Ямар бараанд тохирох вэ — дахин дахин авдаг бараа */
const goods = [
  "Муур, нохойн хоол, элс",
  "Живх, хүүхдийн хоол",
  "Ус, кофе, цай",
  "Арьс арчилгаа, гоо сайхан",
  "Витамин, нэмэлт тэжээл",
  "Гэр ахуйн бараа",
];

export function GoodFit() {
  return (
    <section aria-labelledby="fit-title" className="container-page mt-16 sm:mt-24">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
        <Reveal>
          <h2 id="fit-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Ямар бараанд тохирох вэ
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
            Дуусахаараа дахин авдаг бараа. Хувцас, гутал, бэлэг шиг нэг удаа авдаг бараанд тохиромжгүй.
          </p>
        </Reveal>
        <Reveal>
          <ul className="flex flex-wrap gap-2.5">
            {goods.map((g) => (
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
