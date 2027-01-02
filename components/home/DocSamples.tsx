import Link from "next/link";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { SAMPLE_DETAILS, SAMPLE_INPUT } from "@/components/bichuuleh/landing/sample";
import { ReportView } from "@/components/geree/ReportView";
// Бүх төрлийн тодорхойлолтыг бүртгэнэ (серверт): buildContract үүнгүйгээр төрлөө олохгүй
import "@/lib/bichuuleh/registry";
import { buildContract } from "@/lib/bichuuleh/build";
import type { ContractModel } from "@/lib/bichuuleh/compose";
import type { CheckReport } from "@/lib/geree/check/types";

/**
 * Жинхэнэ бичгийн эхний хэсгийг жижигрүүлж харуулна (640px хуудас, 0.5 дахин). Зөвхөн зураг мэт: дэлгэц уншигч,
 * Tab товч дотогш орохгүй — утгыг нь хажуугийн тайлбар, бүтэн жишээний холбоос хэлнэ.
 */
function Thumb({ children }: { children: React.ReactNode }) {
  return (
    <div data-thumb aria-hidden="true" inert className="relative h-[180px] overflow-hidden rounded-t-xl border-b border-line bg-bg sm:h-[290px]">
      <div className="absolute left-1/2 top-5 w-[640px] origin-top -translate-x-1/2 scale-50">{children}</div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent" />
    </div>
  );
}

/** «Та юу авах вэ?» — бичиг бүр юу болох, хэнд өгөхийг энгийн үгээр, жинхэнэ жишээтэй нь */
export function DocSamples({ drafting, report, papers }: { drafting: boolean; report: CheckReport; papers: { letter: ContractModel; claim: ContractModel } }) {
  const docs = [
    {
      name: "Тайлан",
      who: "Танд",
      text: "Юунд анхаарах, хууль юу гэж заасан, дараа нь юу хийхийг энгийн үгээр тайлбарлана.",
      href: "/services/geree#sample",
      link: "Бүтэн тайлан үзэх",
      doc: <ReportView report={report} transcript={null} typeLabel="Байр түрээс" date="2026-12-14T03:00:00Z" pages={2} />,
    },
    ...(drafting
      ? [
          {
            name: "Гэрээ",
            who: "Хоёр талд",
            text: "Тохирсон дүн, хугацаа, нөхцөлийг тань бичсэн гэрээ. Хавсралт, гарын үсэг зурахаас өмнө шалгах зүйлсийн жагсаалттай.",
            href: "/services/geree-bichuuleh#sample",
            link: "Бүтэн гэрээ үзэх",
            doc: <ContractDocument m={{ ...buildContract(SAMPLE_INPUT, null, SAMPLE_DETAILS), attachments: [] }} />,
          },
        ]
      : []),
    {
      name: "Шаардах бичиг",
      who: "Нөгөө талд",
      text: "Дэлгүүр, компани, түрээслүүлэгчид өгөх албан бичиг. Юу болсон, юу хүсэж байгаа, хэзээ хариу өгөхийг бичнэ.",
      doc: <ContractDocument m={papers.letter} />,
    },
    {
      name: "Нэхэмжлэл",
      who: "Шүүхэд",
      text: "Нөгөө тал зөвшөөрөхгүй бол шүүхэд өгөх бичиг. Шүүхийн шаарддаг хэсгүүдийн дарааллаар бичигдэнэ.",
      href: "/services/gomdol#sample",
      link: "Бүтэн нэхэмжлэл үзэх",
      doc: <ContractDocument m={papers.claim} />,
    },
  ];
  return (
    <>
      <ul className={`mt-8 grid gap-4 ${drafting ? "sm:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}>
        {docs.map((d) => (
          <li key={d.name} data-doc={d.name} className="card flex min-w-0 flex-col">
            <Thumb>{d.doc}</Thumb>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 text-xl font-bold">
                {d.name}
                <span className="text-[14px] font-semibold text-accent-strong">{d.who}</span>
              </h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed">{d.text}</p>
              {d.href && (
                <Link href={d.href} className="link mt-2 self-start py-2 text-[15px]">
                  {d.link}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-muted">
        Жишээнүүд зохиомол хүн, дэлгүүр, гэрээтэй. Гэрээ шалгуулахад тайлангийн хажууд гэрээгээ засуулахаар нөгөө талд өгөх санал гарна. Ажил
        олгогчтой маргаанд хөдөлмөрийн маргаан таслах комисст өгөх гомдол гарна.
      </p>
    </>
  );
}
