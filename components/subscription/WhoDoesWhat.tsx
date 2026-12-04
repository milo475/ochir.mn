import { Check } from "@/components/PlanCards";
import { Reveal } from "@/components/Reveal";

/** Хэн юу хийх вэ — дэлгүүр ба Ochir-ийн үүрэг */
const sides: { who: string; items: string[] }[] = [
  {
    who: "Та",
    items: [
      "QPay-ийн merchant эрх авна (QPay-ээс)",
      "Сар бүр авдаг бараа, хямдралаа сонгоно",
      "Бүртгэлийн линкээ худалдан авагчиддаа түгээнэ",
      "Өөрөө хүргэх бол — төлөгдсөн захиалгаа хүргэнэ",
    ],
  },
  {
    who: "Бид",
    items: [
      "Дэлгүүрийн тань бүртгэлийн хуудсыг нээж тохируулна",
      "Хүргэлт бүрийн өмнө SMS сануулга, төлбөрийн линк илгээнэ",
      "Төлбөр орсныг шалгаж, төлөөгүй удааг алгасна",
      "Ochir-оор хүргүүлбэл — хүргэж, 7 хоног бүр тайлан өгнө",
    ],
  },
];

export function WhoDoesWhat() {
  return (
    <section aria-labelledby="who-title" className="container-page mt-16 sm:mt-24">
      <Reveal className="max-w-2xl">
        <h2 id="who-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Хэн юу хийх вэ
        </h2>
      </Reveal>
      <div className="mt-10 grid gap-3 md:grid-cols-2">
        {sides.map((s) => (
          <Reveal key={s.who} className="card p-6 sm:p-7">
            <h3 className="text-xl font-bold">{s.who}</h3>
            <ul className="mt-4 space-y-3 text-[15px]">
              {s.items.map((it) => (
                <li key={it} className="flex gap-2.5">
                  <Check />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
