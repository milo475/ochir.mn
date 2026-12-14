/**
 * Hero-ийн зураг: «жижиг үсгийг томруул» — жижиг бичигтэй гэрээний хуудас,
 * нэг заалт нь томруулдаг шилэн дор томорч, тэмдэглэгдсэн. (Зохиомол гэрээ.)
 * Шил нь тэмдэглэсэн мөрийн дотор байрлана — дэлгэцийн өргөн өөрчлөгдөж мөр
 * хугарсан ч төв нь яг тэр мөр дээр байна.
 */
const LINES = [
  "1.1. Түрээслүүлэгч нь өөрийн өмчлөлийн орон сууцыг Түрээслэгчид түрээслүүлнэ.",
  "1.2. Гэрээ 12 сарын хугацаатай бөгөөд талууд тохиролцож сунгаж болно.",
  "2.1. Түрээсийн төлбөр сард 1 200 000 төгрөг байна.",
  "2.2. Төлбөрийг сар бүрийн 5-ны дотор дансаар шилжүүлнэ.",
  "3.1. Түрээслэгч байрыг зориулалтын дагуу ашиглана.",
  "3.2. Төлбөрийг хугацаандаа төлөөгүй бол хоног тутамд төлбөрийн 1 хувиар алданги тооцно.",
  "3.3. Түрээслэгч байранд өөрчлөлт хийхдээ зөвшөөрөл авна.",
  "4.1. Түрээслүүлэгч гэрээг хүссэн үедээ мэдэгдэлгүйгээр цуцлах эрхтэй.",
  "4.2. Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад буцаан олгоно.",
  "5.1. Гэрээнд гарын үсэг зурснаар хүчин төгөлдөр болно.",
];
const MARKED = 5;

function Lens() {
  return (
    <span className="absolute -right-[10%] top-1/2 z-10 block w-[62%] -translate-y-1/2 rotate-[1.5deg]">
      <span className="relative block aspect-square w-full overflow-hidden rounded-full border-[6px] border-ink bg-surface shadow-[0_22px_40px_-18px_rgb(var(--ink-rgb)/0.55)]">
        <span className="absolute inset-0 grid place-items-center p-[12%]">
          <span className="font-serif text-[clamp(13px,3.6vw,18px)] leading-snug text-ink">
            …хоног тутамд төлбөрийн <mark className="whitespace-nowrap rounded bg-accent px-1 text-accent-ink">1 хувиар алданги</mark> тооцно.
          </span>
        </span>
      </span>
      <span className="absolute -bottom-[12%] left-[2%] h-[13%] w-[30%] origin-right rotate-[-42deg] rounded-full bg-ink" aria-hidden="true" />
      <span className="absolute -bottom-12 right-[4%] whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 font-sans text-[12px] font-semibold text-surface sm:text-[13px]">
        Иргэний хууль 232.6: хоногт 0,5% хүртэл
      </span>
    </span>
  );
}

export function FinePrint() {
  return (
    <figure className="relative mx-auto w-full max-w-[440px] pb-16 pr-4 sm:pr-8 lg:max-w-[500px]">
      <figcaption className="sr-only">Жижиг үсгээр бичсэн гэрээний нэг заалтыг томруулж харуулсан жишээ (зохиомол гэрээ)</figcaption>
      <div className="rotate-[-1.5deg] rounded-md border border-line bg-surface px-6 pb-8 pt-7 shadow-[0_1px_0_rgb(var(--line-rgb)),0_18px_40px_-24px_rgb(var(--ink-rgb)/0.35)]">
        <p className="text-center font-serif text-[11px] font-bold tracking-wide text-ink" aria-hidden="true">
          ОРОН СУУЦ ТҮРЭЭСЛЭХ ГЭРЭЭ
        </p>
        <div className="mt-3 space-y-[5px] font-serif text-[7.5px] leading-[1.45] text-muted" aria-hidden="true">
          {LINES.map((l, i) =>
            i === MARKED ? (
              <p key={i} className="relative">
                <span className="rounded-sm bg-accent/25 text-ink">{l}</span>
                <Lens />
              </p>
            ) : (
              <p key={i}>{l}</p>
            ),
          )}
        </div>
        <div className="mt-6 flex justify-between font-serif text-[7.5px] text-muted" aria-hidden="true">
          <span>Түрээслүүлэгч: ____________</span>
          <span>Түрээслэгч: ____________</span>
        </div>
      </div>
    </figure>
  );
}
