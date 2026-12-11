import { Reveal } from "@/components/Reveal";

/** "Хэрхэн ажилладаг" — бодит дараалал тул дугаартай 4 алхам */
const steps: { title: string; text: string }[] = [
  {
    title: "Бүртгүүлээд төлнө",
    text: "Багцаа сонгоод бизнесийн нэр, утас, имэйлээ бөглөнө. Эхний сарын төлбөрөө онлайнаар төлмөгц нэвтрэх эрх тань шууд үүснэ.",
  },
  {
    title: "Жолоочоо нэмнэ",
    text: "Нэр, утсыг нь оруулахад жолооч бүрт тусдаа линк гарна. Жолооч утсандаа нээгээд шууд ажиллана — апп татах, нууц үг хэрэггүй.",
  },
  {
    title: "Захиалгаа өгнө",
    text: "Хүлээн авагч, утас, хаяг, авах мөнгийг оруулаад жолоочдоо өгнө. Хүлээн авагчид хянах линкийг SMS-ээр илгээнэ.",
  },
  {
    title: "Хянана",
    text: "Жолооч «Замд гарлаа», «Хүргэлээ» дармагц танд харагдана. Хэн хэдийг хүргэж, хэдэн төгрөг авсныг өдрийн тайлангаас харна.",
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
          Тэр өдрөө эхэлнэ — гэрээ, уулзалт, суулгац хэрэггүй.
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
