"use client";

import { PRINT_A4_CSS, PrintStyle } from "@/components/PrintStyle";
import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import { PdfButtons } from "@/components/PdfButtons";
import { claimModel, demandLetter, EMPTY_ME, renderClaim, renderDemandLetter, renderReport, reportModel, type Me } from "@/lib/gomdol/v2/docs";
import { claimGuide, letterGuide } from "@/lib/gomdol/v2/guide";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import { loadCourt, loadMe, saveCourt, saveMe } from "@/lib/gomdol/v2/local";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import { claimPdf, letterPdf } from "@/lib/pdf/document";
import { LawyerReview } from "../../huulch/LawyerReview";
import { LetterDocument } from "../LetterDocument";
import { ClaimDocument } from "./ClaimDocument";
import { NextSteps } from "./NextSteps";
import { ReportDocument } from "./ReportDocument";
import { SimilarCases } from "./SimilarCases";
import { Wizard } from "./Wizard";

type Tab = "report" | "letter" | "claim";

const ME_FIELDS: { k: keyof Me; label: string; auto: string; wide?: boolean }[] = [
  { k: "surname", label: "Ургийн овог", auto: "family-name" },
  { k: "parentName", label: "Эцэг (эх)-ийн нэр", auto: "additional-name" },
  { k: "givenName", label: "Нэр", auto: "given-name" },
  { k: "rd", label: "Регистрийн дугаар (заавал биш)", auto: "off" },
  { k: "address", label: "Оршин суугаа хаяг", auto: "street-address", wide: true },
  { k: "phone", label: "Утас", auto: "tel" },
  { k: "email", label: "И-мэйл (заавал биш)", auto: "email" },
];

/**
 * Бэлэн гомдол v2: тайлан · шаардлага · нэхэмжлэл (эсвэл өргөдөл). Таны мэдээлэл, сонгосон шүүх зөвхөн энэ
 * төхөөрөмжид. Идэвхтэй бичгийг л хэвлэнэ (бусад нь DOM-д байхгүй).
 */
export function ResultV2({
  token,
  result: r,
  input,
  reviseInput,
  date,
  priceMnt,
  revisionAvailable,
  onRevised,
}: {
  token: string;
  result: ComplaintResultV2;
  input: ComplaintInputV2;
  /** Засварын маягтын эхний утга — бүтээгүй засвар байвал түүнийх */
  reviseInput: ComplaintInputV2;
  date: string;
  priceMnt: number;
  revisionAvailable: boolean;
  onRevised: () => void;
}) {
  const [me, setMe] = useState<Me>(EMPTY_ME);
  const [court, setCourt] = useState("");
  const [tab, setTab] = useState<Tab>("report");
  const [answers, setAnswers] = useState<string[]>(() => r.followUps.map(() => ""));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMe(loadMe());
    setCourt(loadCourt(token));
  }, [token]);

  const when = useMemo(() => new Date(date), [date]);
  const report = useMemo(() => reportModel(r, input, when), [r, input, when]);
  const claim = useMemo(() => claimModel(r, input, me, when, court || null), [r, input, me, when, court]);
  const letter = useMemo(() => demandLetter(r, me, when), [r, me, when]);
  const text = tab === "report" ? renderReport(report) : tab === "letter" ? renderDemandLetter(r, me, when) : renderClaim(claim);
  // Тайлан нь өөрт нь зориулсан тул файлгүй, хэвлэнэ
  const pdf = useMemo(() => (tab === "letter" ? letterPdf(letter) : tab === "claim" ? claimPdf(claim) : null), [tab, letter, claim]);
  const thirdLabel = r.kind === "labor" ? "Өргөдөл" : "Нэхэмжлэл";
  const courts = r.courts ? [r.courts.civil, ...(r.courts.simplified ? [r.courts.simplified] : [])] : [];

  const updateMe = (k: keyof Me, v: string) =>
    setMe((m) => {
      const n = { ...m, [k]: v };
      saveMe(n);
      return n;
    });
  const pickCourt = (c: string) => {
    setCourt(c);
    saveCourt(token, c);
  };

  async function sendFollowUps() {
    setBusy(true);
    setError(null);
    try {
      const followUps = r.followUps.map((q, i) => ({ q, a: answers[i]?.trim() ?? "" })).filter((f) => f.a);
      if (!followUps.length) throw new Error("Аль нэг асуултад нь хариулаарай.");
      const res = await fetch(`/api/gomdol/${token}/revise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, followUps }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      onRevised();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card no-print p-5" aria-labelledby="me-h">
        <h2 id="me-h" className="text-base font-bold">
          Таны мэдээлэл
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Шаардлага, {thirdLabel.toLowerCase()}-д орно. Зөвхөн энэ төхөөрөмжид хадгалагдана — бидэн рүү, AI руу илгээгдэхгүй. Нэхэмжлэлд овог, эцгийн нэр, нэр, хаяг
          заавал байна (Иргэний хэрэг шүүхэд хянан шийдвэрлэх тухай хуулийн 62.1.2).
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {ME_FIELDS.map((f) => (
            <input
              key={f.k}
              className={`field ${f.wide ? "sm:col-span-2" : ""}`}
              placeholder={f.label}
              aria-label={f.label}
              value={me[f.k]}
              maxLength={f.k === "address" ? 300 : 100}
              autoComplete={f.auto}
              onChange={(e) => updateMe(f.k, e.target.value)}
            />
          ))}
        </div>
      </section>

      <div>
        <div className="no-print flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1" role="tablist" aria-label="Бичгүүд">
          {(
            [
              ["report", "Тайлан"],
              ["letter", "Шаардлага"],
              ["claim", thirdLabel],
            ] as [Tab, string][]
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`min-h-[44px] flex-1 rounded-lg px-3 text-[15px] font-semibold transition-colors ${tab === k ? "bg-ink text-surface" : "text-ink hover:bg-bg"}`}
            >
              {l}
            </button>
          ))}
        </div>

        {tab === "claim" && r.kind === "court" && (
          <section className="no-print mt-4 rounded-xl border border-line bg-bg p-4" aria-labelledby="court-h">
            <h3 id="court-h" className="text-[15px] font-bold">
              Аль шүүхэд өгөх вэ?
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Шүүхийн нэрийг програм автоматаар бичихгүй. Тайлангийн «ТАВ. Дараагийн алхам» хэсгийг уншаад, шүүхийн бүртгэл эсвэл e-court.mn-ээс тодруулж сонгоно уу.
            </p>
            <div className="mt-3 space-y-2">
              {courts.map((c) => (
                <label key={c} className="flex items-start gap-2 text-[14px]">
                  <input type="radio" name="court" className="mt-1 accent-ink" checked={court === c} onChange={() => pickCourt(c)} />
                  <span>{c}</span>
                </label>
              ))}
              <input className="field" placeholder="Өөр шүүхийн нэр бичих" value={courts.includes(court) ? "" : court} maxLength={200} onChange={(e) => pickCourt(e.target.value)} />
            </div>
          </section>
        )}

        {pdf && <PdfButtons doc={pdf} />}
        <div className="no-print mb-3 mt-4 flex flex-wrap items-center gap-2">
          <CopyButton text={text} label="Хуулах" />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
          >
            Хэвлэх / PDF
          </button>
        </div>
        <PrintStyle css={PRINT_A4_CSS} />
        {tab === "report" && <ReportDocument m={report} id="gomdol-report" />}
        {tab === "letter" && <LetterDocument m={letter} id="gomdol-letter" />}
        {tab === "claim" && <ClaimDocument m={claim} id="gomdol-claim" />}
      </div>

      {/* Нэг удаа ачаална; шаардлагын хэсэгт дараагийн алхам нь гол тул тэнд нуугдана */}
      <div hidden={tab === "letter"}>
        <SimilarCases token={token} />
      </div>
      {tab === "letter" && <NextSteps steps={letterGuide(r, input)} reply={{ token, days: r.letter.deadlineDays, at: 2 }} />}
      {tab === "claim" && <NextSteps steps={claimGuide(r, input)} />}
      <LawyerReview kind="gomdol" token={token} />

      {revisionAvailable && r.followUps.length > 0 && !editing && (
        <section className="card no-print border-accent/50 p-5" aria-labelledby="fu-h">
          <h2 id="fu-h" className="text-base font-bold">
            Нэмэлт мэдээлэл өгвөл бичгийг сайжруулна
          </h2>
          <p className="mt-1 text-[13px] text-muted">Нэг удаа үнэгүй. Мэдэж байгаа асуултдаа л хариулаарай.</p>
          <div className="mt-3 space-y-3">
            {r.followUps.map((q, i) => (
              <label key={q} className="block">
                <span className="text-[14px] font-semibold">{q}</span>
                <input
                  className="field mt-1"
                  value={answers[i] ?? ""}
                  maxLength={1000}
                  onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </label>
            ))}
          </div>
          {error && (
            <p className="mt-3 rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px]" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => void sendFollowUps()}>
            {busy ? "Илгээж байна…" : "Нэмээд дахин бичүүлэх — үнэгүй"}
          </button>
        </section>
      )}

      {revisionAvailable && (
        <section className="card no-print space-y-3 p-5">
          {editing ? (
            <Wizard priceMnt={priceMnt} door={input.door} mode="revise" type={input.type} token={token} initial={reviseInput} onDone={onRevised} />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px]">Хариултаа нэмэх, засах зүйл байна уу? Нэг удаа үнэгүй засаад дахин бичүүлж болно.</p>
              <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
                Хариултаа засах
              </button>
            </div>
          )}
        </section>
      )}

      <p className="no-print text-[13px] leading-relaxed text-muted">
        AI-ийн бичсэн загвар — хуулийн зөвлөгөө биш. Илгээх, өгөхөөсөө өмнө баримт, дүн, огноог өөрөө шалгаарай. Хуулийн ишлэлийг програм legalinfo.mn-ийн тексттэй
        тулгадаг.
      </p>
    </div>
  );
}
