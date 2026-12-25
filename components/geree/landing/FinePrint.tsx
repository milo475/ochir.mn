/**
 * Hero-ийн зураг: «жижиг үсгийг томруул» — жижиг бичигтэй гэрээний хуудас (жинхэнэ гэрээний бүтэцтэй:
 * нэр, огноо, дугаар, газар, талуудын танилцуулга, «НЭГ. …» бүлгүүд, «ГЭРЭЭ БАЙГУУЛСАН» гарын үсэг),
 * нэг заалт нь томруулдаг шилэн дор томорч, тэмдэглэгдсэн. (Зохиомол гэрээ, хүмүүс.)
 * Шил нь тэмдэглэсэн мөрийн дотор байрлана — дэлгэцийн өргөн өөрчлөгдөж мөр
 * хугарсан ч төв нь яг тэр мөр дээр байна.
 * «Жишээ гэрээ» шошго, дүгнэлт нь хуудасны гадна, дээр нь — утсанд зургийг тайрсан ч (`crop`) тасрахгүй.
 * Тоонууд нь late-fee.ts-ээс.
 */
import { tg } from "@/data/prices";
import { CONTRACT_PERCENT, LEGAL_PERCENT, SAMPLE_LATE_DAYS, SAMPLE_RENT_MNT, lateFee, percentText } from "./late-fee";

const RENT_TEXT = `${tg(SAMPLE_RENT_MNT).replace("₮", "")} төгрөг`;
const LATE_TEXT = `${percentText(CONTRACT_PERCENT)} хувиар алданги`;

const CHAPTERS: { h: string; lines: string[] }[] = [
  {
    h: "НЭГ. ЕРӨНХИЙ ЗҮЙЛ",
    lines: [
      "1.1. Түрээслүүлэгч нь өөрийн өмчлөлийн орон сууцыг Түрээслэгчид түрээслүүлнэ.",
      "1.2. Гэрээ 12 сарын хугацаатай бөгөөд талууд тохиролцож сунгаж болно.",
    ],
  },
  {
    h: "ХОЁР. ТҮРЭЭСИЙН ТӨЛБӨР",
    lines: [`2.1. Түрээсийн төлбөр сард ${RENT_TEXT} байна.`, "2.2. Төлбөрийг сар бүрийн 5-ны дотор дансаар шилжүүлнэ."],
  },
  {
    h: "ГУРАВ. ТАЛУУДЫН ЭРХ, ҮҮРЭГ",
    lines: [
      "3.1. Түрээслэгч байрыг зориулалтын дагуу ашиглана.",
      `3.2. Төлбөрийг хугацаандаа төлөөгүй бол хоног тутамд төлбөрийн ${LATE_TEXT} тооцно.`,
      "3.3. Түрээслэгч байранд өөрчлөлт хийхдээ зөвшөөрөл авна.",
    ],
  },
  {
    h: "ДӨРӨВ. ГЭРЭЭ ЦУЦЛАХ",
    lines: [
      "4.1. Түрээслүүлэгч гэрээг хүссэн үедээ мэдэгдэлгүйгээр цуцлах эрхтэй.",
      "4.2. Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад буцаан олгоно.",
    ],
  },
  { h: "ТАВ. БУСАД", lines: ["5.1. Гэрээ талууд гарын үсэг зурснаар хүчин төгөлдөр болно."] },
];
/** Томруулсан заалт: 3.2 */
const MARKED = { chapter: 2, line: 1 };

function Lens() {
  return (
    <span className="absolute -right-[10%] top-1/2 z-10 block w-[62%] -translate-y-1/2 rotate-[1.5deg]">
      <span className="relative block aspect-square w-full overflow-hidden rounded-full border-[6px] border-ink bg-surface shadow-[0_22px_40px_-18px_rgb(var(--ink-rgb)/0.55)]">
        <span className="absolute inset-0 grid place-items-center p-[12%]">
          <span className="font-serif text-[clamp(13px,3.6vw,18px)] leading-snug text-ink">
            …хоног тутамд төлбөрийн <mark className="whitespace-nowrap rounded bg-accent px-1 text-accent-ink">{LATE_TEXT}</mark> тооцно.
          </span>
        </span>
      </span>
      <span className="absolute -bottom-[12%] left-[2%] h-[13%] w-[30%] origin-right rotate-[-42deg] rounded-full bg-ink" aria-hidden="true" />
      <span className="absolute -bottom-12 right-[4%] whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 font-sans text-[clamp(10.5px,3.2vw,12px)] font-semibold text-surface sm:text-[13px]">
        Иргэний хууль 232.6: хоногт {percentText(LEGAL_PERCENT)}% хүртэл
      </span>
    </span>
  );
}

/** `crop` — нүүр: утас, таблетад томруулсан заалт орчмын хэсэг л харагдана (lg-ээс бүтэн хуудас) */
export function FinePrint({ crop = false }: { crop?: boolean }) {
  return (
    <figure className="mx-auto w-full max-w-[440px] lg:max-w-[500px]">
      <figcaption>
        <span className="tag border-ink bg-surface text-[13px] text-ink">Жишээ гэрээ</span>
        <span className="sr-only">. Жижиг үсгээр бичсэн нэг заалтыг томруулж харуулсан зураг. </span>
        <span className="mt-2 block text-[16px] font-semibold leading-relaxed text-ink">
          <span className="inline-block">
            {SAMPLE_LATE_DAYS} хоног хоцорвол <span className="whitespace-nowrap rounded bg-tertiary/20 px-1 font-bold">{lateFee(CONTRACT_PERCENT)}</span>.
          </span>{" "}
          <span className="inline-block">
            Хуулиар хамгийн ихдээ <span className="whitespace-nowrap rounded bg-accent px-1 font-bold text-accent-ink">{lateFee(LEGAL_PERCENT)}</span>
          </span>
        </span>
      </figcaption>
      <div
        className={
          crop
            ? "mt-1 h-[286px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_5%,#000_94%,transparent)] sm:h-[306px] lg:mt-4 lg:h-auto lg:overflow-visible lg:[mask-image:none]"
            : "mt-4"
        }
      >
        <div className={`relative pb-16 pr-4 sm:pr-8 ${crop ? "-mt-[84px] sm:-mt-[70px] lg:mt-0" : ""}`}>
          <div className="rotate-[-1.5deg] rounded-md border border-line bg-surface px-6 pb-7 pt-6 shadow-[0_1px_0_rgb(var(--line-rgb)),0_18px_40px_-24px_rgb(var(--ink-rgb)/0.35)]">
            <div aria-hidden="true" className="font-serif text-ink">
              <p className="text-center text-[11px] font-bold tracking-wide">ОРОН СУУЦ ТҮРЭЭСЛЭХ ГЭРЭЭ</p>
              <div className="mt-2 flex justify-between text-[7px] text-muted">
                <span>2026.12.01</span>
                <span>№ 01</span>
                <span>Улаанбаатар хот</span>
              </div>
              <p className="mt-2.5 text-justify indent-4 text-[7.5px] leading-[1.45] text-muted">
                Нэг талаас Б.Болд (цаашид «Түрээслүүлэгч» гэх), нөгөө талаас Д.Сараа (цаашид «Түрээслэгч» гэх) нар Иргэний хуулийг үндэслэн
                харилцан тохиролцож энэхүү гэрээг байгуулав.
              </p>
              <div className="mt-1.5 space-y-[3px] text-[7.5px] leading-[1.45] text-muted">
                {CHAPTERS.map((c, ci) => (
                  <div key={c.h}>
                    <p className="pt-1 text-center text-[7px] font-bold tracking-wide text-ink">{c.h}</p>
                    {c.lines.map((l, li) =>
                      ci === MARKED.chapter && li === MARKED.line ? (
                        <p key={li} className="relative">
                          <span className="rounded-sm bg-accent/25 text-ink">{l}</span>
                          <Lens />
                        </p>
                      ) : (
                        <p key={li}>{l}</p>
                      ),
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[7px] font-bold tracking-wide">ГЭРЭЭ БАЙГУУЛСАН:</p>
              <div className="mt-1.5 grid grid-cols-2 gap-4 text-[7px] text-muted">
                <div>
                  <p className="font-bold text-ink">ТҮРЭЭСЛҮҮЛЭГЧ:</p>
                  <p className="mt-2">................ /Б.Болд/</p>
                </div>
                <div>
                  <p className="font-bold text-ink">ТҮРЭЭСЛЭГЧ:</p>
                  <p className="mt-2">................ /Д.Сараа/</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
