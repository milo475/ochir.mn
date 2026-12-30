import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { COURTS_SOURCE } from "@/lib/gomdol/v2/courts";
import { FEE_SOURCE } from "@/lib/gomdol/v2/fee";
import { LAW_USE } from "@/lib/home/laws";

/** AI иш татдаг хуулийн сан + хураамж, харьяалах шүүхийг код тооцдог хоёр хууль */
const LAWS = [
  ...LAW_SOURCES.map((l) => ({ url: l.url, title: LAW_USE[l.code].short ?? l.title, use: LAW_USE[l.code].use })),
  { url: FEE_SOURCE.url, title: FEE_SOURCE.law, use: "Шүүхийн хураамжийн тооцоо" },
  { url: COURTS_SOURCE.url, title: COURTS_SOURCE.law, use: "Аль шүүхэд өгөх" },
];

/** Бичигт хэрэглэдэг хуулиуд — албан ёсны хуудас руу нь холбоостой */
export function Laws() {
  return (
    <>
      <ul className="mt-6 grid gap-x-8 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3">
        {LAWS.map((l) => (
          <li key={l.url} className="border-t border-surface/20">
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full items-start justify-between gap-4 py-4 focus-visible:outline-surface sm:py-5"
            >
              <span>
                <span className="block text-[16px] font-semibold leading-snug text-surface group-hover:underline sm:text-[17px]">{l.title}</span>
                <span className="mt-1 block text-[15px] leading-snug text-surface/75">{l.use}</span>
              </span>
              <svg className="mt-0.5 h-5 w-5 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6 border-t border-surface/20 pt-5 text-[15px] leading-relaxed text-surface/75">
        AI чат, гэрээ шалгах, гомдол бичих, «Өөр гэрээ, бичиг» бүгд эдгээрээс гадна legalinfo.mn дээрх мөрдөгдөж байгаа бүх хуулиас хайна.
      </p>
    </>
  );
}
