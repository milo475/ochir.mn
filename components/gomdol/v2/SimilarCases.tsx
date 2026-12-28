"use client";

import { useEffect, useState } from "react";
import type { SimilarCase, SimilarCases as Data } from "@/lib/cases/similar";
import { fmtMnt } from "@/lib/gomdol/v2/docs";

const OUTCOME: Record<SimilarCase["outcome"], string> = {
  granted: "Нэхэмжлэлийг хангасан",
  partial: "Заримыг нь хангасан",
  dismissed: "Хэрэгсэхгүй болгосон",
  settled: "Талууд эвлэрсэн",
  admitted: "Хариуцагч зөвшөөрсөн",
  withdrawn: "Нэхэмжлэгч татгалзсан",
};
const LAW: Record<string, string> = { IH: "Иргэний хууль", HT: "Хөдөлмөрийн тухай хууль", HEHT: "Хэрэглэгчийн эрхийг хамгаалах тухай хууль", DT: "Даатгалын тухай хууль", HHT: "Харилцаа холбооны тухай хууль" };

/** «IH-302.1», «IH-232.6» → «Иргэний хууль 302.1, 232.6» */
export function lawsText(laws: string[]): string {
  const by = new Map<string, string[]>();
  for (const l of laws) {
    const [code, no] = [l.slice(0, l.indexOf("-")), l.slice(l.indexOf("-") + 1)];
    if (LAW[code]) by.set(code, [...(by.get(code) ?? []), no]);
  }
  return [...by].map(([c, nos]) => `${LAW[c]} ${nos.join(", ")}`).join("; ");
}

function Case({ c }: { c: SimilarCase }) {
  const laws = lawsText(c.laws);
  return (
    <li className="rounded-xl border border-line bg-bg p-4 text-[15px] leading-relaxed">
      <p className="text-[16px] font-bold text-ink">{OUTCOME[c.outcome]}</p>
      {(c.awardedMnt !== null || c.rejectedMnt !== null) && (
        <p>
          {c.awardedMnt !== null && <>Гаргуулсан дүн: {fmtMnt(c.awardedMnt)}₮. </>}
          {c.rejectedMnt !== null && <>Хасагдсан дүн: {fmtMnt(c.rejectedMnt)}₮.</>}
        </p>
      )}
      {laws && <p>Үндэслэсэн хууль: {laws}</p>}
      {!!c.same.length && <p>Таны хэрэгтэй адил зүйл: {c.same.join(", ")}</p>}
      {c.appealed && <p>Дээд шатны шүүхээр дахин хянагдсан. Эцсийн шийдвэр нь өөр байж магадгүй.</p>}
      <p className="mt-1 text-[13px] text-muted">
        {c.court}, {c.date.replace(/-/g, ".")}, {c.number}
      </p>
      <a href={c.url} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-block py-1 text-[14px]">
        shuukh.mn дээр бүтнээр унших
      </a>
    </li>
  );
}

function Share({ s }: { s: NonNullable<Data["share"]> }) {
  const rows: [string, number][] = [
    ["Бүтэн хангасан", s.granted],
    ["Заримыг нь хангасан", s.partial],
    ["Эвлэрсэн, эсвэл хариуцагч зөвшөөрсөн", s.agreed],
    ["Хэрэгсэхгүй болгосон", s.dismissed],
    ["Нэхэмжлэгч өөрөө татгалзсан", s.withdrawn],
  ];
  return (
    <div>
      <h3 className="text-[15px] font-bold text-ink">Ийм төрлийн {fmtMnt(s.total)} хэрэг яаж дууссан бэ?</h3>
      <dl className="mt-3 space-y-2.5 text-[14px]">
        {rows.map(([label, n]) => {
          const pct = Math.round((n / s.total) * 100);
          return (
            <div key={label}>
              <div className="flex justify-between gap-3">
                <dt>{label}</dt>
                <dd className="m-0 whitespace-nowrap font-semibold tabular-nums text-ink">
                  {n > 0 && pct === 0 ? "<1" : pct}% <span className="font-normal text-muted">({fmtMnt(n)})</span>
                </dd>
              </div>
              <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-ink" style={{ width: `${(n / s.total) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </dl>
      <p className="mt-3 text-[13px] text-muted">
        Анхан шатны шүүхийн {s.from.slice(0, 4) === s.to.slice(0, 4) ? s.from.slice(0, 4) : `${s.from.slice(0, 4)}–${s.to.slice(0, 4)}`} оны шийдвэрүүд, shuukh.mn.
      </p>
    </div>
  );
}

export function SimilarCasesView({ data }: { data: Data }) {
  if (!data.cases.length && !data.share) return null;
  return (
    <section className="card no-print space-y-5 p-5 sm:p-6" aria-labelledby="cases-h">
      <div>
        <h2 id="cases-h" className="text-lg font-bold">
          Төстэй хэргийг шүүх яаж шийдсэн бэ?
        </h2>
        <p className="mt-1 text-[14px] leading-relaxed text-muted">
          Маргааны төрөл, хуулийн зүйл, сэдвээр нь программ хайж олсон. Хэрэг бүр өөр тул таных яг ингэж шийдэгдэнэ гэсэн үг биш.
        </p>
      </div>
      {data.share && <Share s={data.share} />}
      {!!data.cases.length && (
        <ul className="space-y-3">
          {data.cases.map((c) => (
            <Case key={c.id} c={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Бичиг бэлэн болсны дараа тусад нь ачаална — алдвал зүгээр л харагдахгүй, бичигт нөлөөлөхгүй */
export function SimilarCases({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/gomdol/${token}/cases`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .then((d) => live && setData(d))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token]);
  return data && <SimilarCasesView data={data} />;
}
