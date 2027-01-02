"use client";

import { useEffect, useMemo, useState } from "react";
import { Basis, Cautions, DetailsForm, Explained, NOTICE, PaperView, Todo } from "@/components/bichuuleh/parts";
import { Steps } from "@/components/guide/Steps";
import type { OnFix } from "@/components/geree/report/Fix";
import { LawyerReview } from "@/components/huulch/LawyerReview";
import { Chip } from "@/components/wizard/Question";
import { compose, contextOf } from "@/lib/bichuuleh/compose";
import { displayAnswer, visibleIn } from "@/lib/bichuuleh/questions";
import { untilDayMn } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type Details, type Note } from "@/lib/bichuuleh/types";
import { kindLabel } from "@/lib/geree/check/kinds";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { PAPER_TITLE, briefOf } from "@/lib/gomdol/v3/brief";
import { NO_PROGRESS, claimOf, flowOf, letterOf, officeOf, paperNotes, stagesOf, waitUntil, type FlowPaper, type PaperKey, type Progress } from "@/lib/gomdol/v3/flow";
import { guideOf } from "@/lib/gomdol/v3/guide";
import { NO_TERMS, pickedTerms, type TermPicks } from "@/lib/gomdol/v3/terms";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import { SimilarCases } from "../v2/SimilarCases";
import { loadPaper, loadProgress, loadTerms, savePaper, saveProgress, saveTerms } from "../storage";
import { BriefView, PaperList } from "./Brief";
import { ContractPart, type SignedContract } from "./Contract";

type Laws = Record<string, VerifiedLawRef>;
type Tab = "report" | "contract" | PaperKey;
const HEADING: Record<PaperKey, string> = { letter: "Нөгөө талдаа өгөх шаардах бичиг", office: "Байгууллагад өгөх гомдол", claim: "Шүүхэд өгөх нэхэмжлэл" };

/** Хүний төхөөрөмжийн өнөөдөр (ISO) */
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());
const cited = (notes: readonly Note[], laws: Laws) => notes.map((n) => ({ text: n.text, law: n.law ? laws[n.law] : null, cite: n.law }));

/**
 * Бэлэн гомдлын багц: тайлан, шаардах бичиг, байгууллагад өгөх гомдол, шүүхийн нэхэмжлэл. Бичиг бүр энэ төхөөрөмж дээр хариултаас угсарна.
 * Нэр, хаяг, данс, явц сервер рүү явахгүй. Зөвхөн нээсэн бичгийг хэвлэнэ. Гэрээ хийсэн маргаанд (`contract`) гэрээг нь шалгасан тайлантай.
 */
export function Result({ id, token, input: answers, laws: own, contract, pages = 0, date, onEdit, onFix }: { id: string; token: string; input: ComplaintInputV3; laws: Laws; contract?: SignedContract; pages?: number; date: string; onEdit: (() => void) | null; onFix?: OnFix }) {
  const [tab, setTab] = useState<Tab>("report");
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [picks, setPicks] = useState<TermPicks>(NO_TERMS);
  useEffect(() => {
    setDetails(loadPaper(id));
    setProgress(loadProgress(id));
    setPicks(loadTerms(id));
  }, [id]);
  const change = (d: Details) => {
    setDetails(d);
    savePaper(id, d);
  };
  const move = (p: Progress) => {
    setProgress(p);
    saveProgress(id, p);
  };

  const pick = (p: TermPicks) => {
    setPicks(p);
    saveTerms(id, p);
  };

  const input = useMemo(() => ({ ...answers, terms: pickedTerms(contract?.report, contract?.transcript ?? [], picks) }), [answers, contract, picks]);
  const laws = useMemo<Laws>(() => ({ ...contract?.report.laws, ...own }), [contract, own]);
  const brief = useMemo(() => briefOf(input), [input]);
  const paper = useMemo(() => (tab === "letter" ? letterOf(input) : tab === "office" ? officeOf(input, progress) : tab === "claim" ? claimOf(input, progress) : null), [tab, input, progress]);
  const tabs: Tab[] = ["report", ...(contract ? (["contract"] as const) : []), ...brief.papers.map((p) => p.key)];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1" role="tablist" aria-label="Бичгүүд">
        {tabs.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`min-h-[44px] flex-1 rounded-lg px-3 text-[15px] font-semibold transition-colors ${tab === k ? "bg-ink text-surface" : "text-ink hover:bg-bg"}`}
          >
            {k === "report" ? "Тайлан" : k === "contract" ? "Гэрээ" : PAPER_TITLE[k]}
          </button>
        ))}
      </div>

      {tab === "report" && (
        <>
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold">Юуг ямар дарааллаар өгөх вэ</h2>
            <PaperList
              b={brief}
              action={(p) => (
                <button type="button" className="link mt-1 min-h-[36px] text-[15px]" onClick={() => setTab(p.key)}>
                  Бичгийг нээх
                </button>
              )}
            />
          </section>
          {contract && <ContractNote c={contract} n={input.terms.length} onOpen={() => setTab("contract")} />}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-lg font-bold">Таны хэргийн товч</h2>
            <BriefView b={brief} />
          </section>
          <Report input={input} laws={laws} onEdit={onEdit} />
        </>
      )}

      {tab === "contract" && contract && <ContractPart c={contract} picks={picks} onPick={pick} date={date} typeLabel={kindLabel(contract.report.key)} pages={pages} onFix={onFix} />}
      {(tab === "office" || tab === "claim") && <Given input={input} tab={tab} p={progress} onChange={move} />}
      {tab !== "report" && tab !== "contract" && paper && ("why" in paper ? <p className={NOTICE}>{paper.why}</p> : <Paper key={tab} paper={paper} input={input} laws={laws} details={details} givenOn={progress.givenOn} date={date} onChange={change} onEdit={onEdit} />)}

      {/* Нэг удаа ачаална */}
      <div hidden={tab !== "report"}>
        <SimilarCases token={token} />
      </div>
      <LawyerReview kind="gomdol" token={token} />
      <p className="no-print text-[13px] leading-relaxed text-muted">
        Бичгүүдийг хуультай тулгасан бэлэн заалтаас таны хариултаар угсарсан. Тохирох эсэхийг нь та өөрөө шийднэ. Өгөхөөсөө өмнө эхнээс нь дуустал уншаарай.
      </p>
    </div>
  );
}

/** Гэрээнээс нь юу олдсон, бичигтээ заалт сонгосон эсэх */
function ContractNote({ c, n, onOpen }: { c: SignedContract; n: number; onOpen: () => void }) {
  const over = c.report.items.filter((i) => i.level === "limit").length;
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
      <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
        <h2 className="text-lg font-bold">Гэрээг тань уншлаа</h2>
        <p>{over ? `Хуультай зөрсөн заалт: ${over}.` : "Шалгасан дүрмээр хуультай зөрсөн заалт олдсонгүй."}</p>
        <p>{n ? `Бичигт тань гэрээний ${n} заалт орсон.` : "Бичигтээ оруулах заалтаа гэрээнээсээ сонгоорой. Сонгоогүй ч бичгүүд тань бэлэн."}</p>
      </div>
      <button type="button" className="btn-ghost" onClick={onOpen}>
        {n ? "Сонголтоо харах" : "Заалтаа сонгох"}
      </button>
    </section>
  );
}

/** Бүх бичгийнх нь анхаарах зүйл, хүний өгсөн хариултууд */
function Report({ input, laws, onEdit }: { input: ComplaintInputV3; laws: Laws; onEdit: (() => void) | null }) {
  const notes = useMemo(() => {
    const papers = [letterOf(input), officeOf(input), claimOf(input, { ...NO_PROGRESS, given: true, stage: stagesOf(input)[0]?.value ?? "" })].filter((p): p is FlowPaper => !!p && "input" in p);
    return [...new Map(papers.flatMap((p) => paperNotes(p).cautions).map((n) => [n.text, n])).values()];
  }, [input]);
  const answers = useMemo(() => visibleIn(flowOf(input.kind)?.questions ?? [], input.answers).map((q) => [q.short, displayAnswer(q, input.answers[q.id])] as const), [input]);
  return (
    <>
      <Cautions title="Анхаарах зүйл" items={cited(notes, laws)} />
      <details className="card p-5 sm:p-6">
        <summary className="cursor-pointer text-lg font-bold">Таны хариулт</summary>
        <dl className="mt-3 space-y-3 text-[15px] leading-relaxed">
          {[["Асуудал", input.name] as const, ...answers, ["Таны бичсэн", input.situation] as const].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[13px] font-semibold text-muted">{label}</dt>
              <dd className="whitespace-pre-line break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
      {onEdit && (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-[15px]">Хариултаа 30 хоног үнэгүй засаж болно. Бүх бичиг тань шууд шинэчлэгдэнэ.</p>
          <button type="button" className="btn-ghost" onClick={onEdit}>
            Хариултаа засах
          </button>
        </section>
      )}
    </>
  );
}

/** Шаардах бичгээ өгсөн эсэх, байгууллагаар орсон байдал: нэхэмжлэл, гомдолд үйл баримт болж орно. Хариулаагүй бол бичигт юу ч нэмэхгүй */
function Given({ input, tab, p, onChange }: { input: ComplaintInputV3; tab: "office" | "claim"; p: Progress; onChange: (p: Progress) => void }) {
  const until = p.given ? waitUntil(input, p.givenOn) : "";
  const stages = tab === "claim" ? stagesOf(input) : [];
  return (
    <section className="card no-print space-y-5 p-5 sm:p-6">
      <fieldset className="space-y-3">
        <legend className="text-[16px] font-bold text-ink">Нөгөө талдаа шаардах бичгээ өгсөн үү?</legend>
        <div className="flex flex-wrap gap-2">
          <Chip on={p.given === true} onClick={() => onChange({ ...p, given: true })}>
            Өгсөн, хугацаандаа биелүүлээгүй
          </Chip>
          <Chip on={p.given === false} onClick={() => onChange({ ...p, given: false, givenOn: "" })}>
            Өгөөгүй
          </Chip>
        </div>
        {p.given && (
          <label className="block text-[14px] font-semibold text-ink">
            Хэзээ өгсөн бэ?
            <input type="date" className="field mt-1 max-w-[220px] font-normal" value={p.givenOn} max={today()} onChange={(e) => onChange({ ...p, givenOn: e.target.value })} />
          </label>
        )}
        {until && until >= today() && (
          <p className="rounded-lg border border-accent/50 bg-accent-soft p-3 text-[15px] text-ink" role="status">
            Бичигт өгсөн хугацаа {untilDayMn(until)} үргэлжилнэ. Түүнээс өмнө өгвөл эрт байна.
          </p>
        )}
      </fieldset>
      {!!stages.length && (
        <fieldset className="space-y-3">
          <legend className="text-[16px] font-bold text-ink">Одоо ямар байдалтай байна вэ?</legend>
          <div className="flex flex-wrap gap-2">
            {stages.map((s) => (
              <Chip key={s.value} on={p.stage === s.value} onClick={() => onChange({ ...p, stage: p.stage === s.value ? "" : s.value })}>
                {s.label}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      <p className="text-[13px] text-muted">Энэ хариулт зөвхөн энэ төхөөрөмж дээр хадгалагдаж, доорх бичигт орно.</p>
    </section>
  );
}

/** Нэг бичиг: нэр хаягаа бөглөх, бичиг өөрөө, тайлбар, дараагийн алхам */
function Paper({ paper: { key, def, input: own }, input, laws, details, givenOn, date, onChange, onEdit }: { paper: FlowPaper; input: ComplaintInputV3; laws: Laws; details: Details; givenOn: string; date: string; onChange: (d: Details) => void; onEdit: (() => void) | null }) {
  /** Огноо бичиг бүрд өөр: шаардах бичиг, нэхэмжлэлийг нэг өдөр гаргадаггүй */
  const dateKey = `date.${key}`;
  const mine = useMemo<Details>(() => ({ ...details, date: details.extra[dateKey] ?? "", extra: { ...details.extra, givenOn } }), [details, dateKey, givenOn]);
  const m = useMemo(() => compose(def, own, { version: 2, clauses: [], laws }, mine), [def, own, laws, mine]);
  const notes = useMemo(() => paperNotes({ key, def, input: own }), [key, def, own]);
  const todo = useMemo(() => def.beforeSigning(contextOf(def, own)), [def, own]);
  const steps = useMemo(() => guideOf(input, key), [input, key]);
  return (
    <>
      <DetailsForm def={def} answers={own.answers} paper details={mine} onChange={(d) => onChange({ ...d, date: "", extra: { ...d.extra, [dateKey]: d.date } })} />
      <section aria-labelledby="paper-h">
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="paper-h" className="text-xl font-bold">
            {HEADING[key]}
          </h2>
          {onEdit && (
            <button type="button" className="btn-ghost min-h-[40px] text-sm" onClick={onEdit}>
              Хариултаа засах
            </button>
          )}
        </div>
        <PaperView m={m} date={date} />
      </section>
      <Explained title="Энэ бичиг юу гэсэн үг вэ?" items={notes.explanation} />
      <Cautions items={cited(notes.cautions, laws)} />
      <Todo title="Гарын үсэг зурах, өгөхөөс өмнө" items={todo} />
      <Basis m={m} laws={laws} />
      <Steps title="Дараа нь юу хийх вэ?" steps={steps} laws={laws} />
    </>
  );
}
