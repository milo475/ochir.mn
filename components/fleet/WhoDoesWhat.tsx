import Link from "next/link";
import { Check } from "@/components/PlanCards";
import { Reveal } from "@/components/Reveal";

/** Хэн юу хийх вэ — эзэн, жолооч, хүлээн авагч */
const sides: { who: string; items: string[] }[] = [
  {
    who: "Та",
    items: [
      "Жолоочоо нэмж, линкийг нь илгээнэ",
      "Захиалгаа оруулж, жолоочдоо өгнө",
      "Газрын зураг дээр хэн хаана явааг харна",
      "Өдрийн тайлан: хүргэсэн, чадаагүй, авсан мөнгө",
    ],
  },
  {
    who: "Жолооч",
    items: [
      "Линкээ утсандаа нээнэ — нууц үг хэрэггүй",
      "Хүлээн авагч руу залгаж, газрын зургаар очно",
      "«Замд гарлаа», «Хүргэлээ» дарж, авсан мөнгөө бичнэ",
      "Хүргэж чадаагүй бол шалтгааныг сонгоно",
    ],
  },
  {
    who: "Хүлээн авагч",
    items: [
      "SMS-ээр хянах линк авна",
      "Өмнө нь хэдэн хүргэлт байгааг харна",
      "Жолооч замд гарсан үед ойролцоо байршлыг харна",
      "Асуух зүйл байвал танд нэг товчоор залгана",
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
        <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
          Хүргэлтийг та өөрийн жолоочоор хийнэ — бид зөвхөн программыг өгнө, мөнгө дамжуулахгүй. Жолоочгүй бол{" "}
          <Link href="/services/delivery" className="link">
            манай хүргэлт
          </Link>
          .
        </p>
      </Reveal>
      <div className="mt-10 grid gap-3 md:grid-cols-3">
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
