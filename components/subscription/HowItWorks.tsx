import { Reveal } from "@/components/Reveal";

/** "Хэрхэн ажилладаг" — бодит дараалал тул дугаартай 4 алхам */
const steps: { title: string; text: string }[] = [
  {
    title: "Линкээ авна",
    text: "Бүртгүүлээд эхний сарын төлбөрөө QPay-ээр төлмөгц дэлгүүрийн тань нэртэй бүртгэлийн хуудас үүснэ. Бараа, хямдралаа нэмж, линкээ Instagram, Facebook, чатаараа түгээнэ.",
  },
  {
    title: "Худалдан авагч бүртгүүлнэ",
    text: "Бараа, тоо, сар бүр эсвэл 14 хоног тутам, эхний өдөр, хаяг, утсаа нэг удаа бөглөнө. Бүртгүүлэхэд төлбөр авахгүй.",
  },
  {
    title: "2 хоногийн өмнө SMS",
    text: "Хүргэлт бүрийн өмнө хувийн линк очно — QPay-ээр төлөх, алгасах, тоо өөрчлөх. Өмнөх өдрийн 20:00 хүртэл төлөөгүй бол тэр удаа алгасна.",
  },
  {
    title: "Төлсөн нь хүргэгдэнэ",
    text: "Мөнгө шууд таны QPay-д. Ochir-оор хүргүүлбэл хүргэх өдрийн өглөө манай хүргэлтэд автоматаар орно; эсвэл жагсаалтаар нь өөрөө хүргэнэ.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="container-page mt-16 sm:mt-24">
      <Reveal className="max-w-2xl">
        <h2 id="how-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Хэрхэн ажилладаг
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
          Нэг удаа тохируулсны дараа сар бүр өөрөө давтагдана — та худалдан авагч бүрт бичиж сануулах шаардлагагүй.
        </p>
      </Reveal>
      <ol className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal as="li" key={s.title} className="card flex flex-col p-5 sm:p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-lg font-bold text-accent-ink">{i + 1}</span>
            <h3 className="mt-4 text-lg font-bold leading-tight">{s.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed">{s.text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
