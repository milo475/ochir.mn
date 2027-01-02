"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { PayNote } from "@/components/PayNote";
import { PagePicker, appendPages, pageTotal, type PageItem } from "@/components/geree/PagePicker";
import { trackStart, trackSubmitted } from "@/components/stats/track";
import { QuestionInput } from "@/components/wizard/Question";
import { Answered, OwnWords, REVIEW, StepFrame, dropQuery, send, stepOf, useStepForm, type StepDef } from "@/components/wizard/StepForm";
import { answerError, displayAnswer, ownWordsError, visibleIn } from "@/lib/bichuuleh/questions";
import { closedNote, group } from "@/lib/bichuuleh/text";
import type { ComplaintType, Door } from "@/lib/gomdol/types";
import { briefOf } from "@/lib/gomdol/v3/brief";
import { flowOf } from "@/lib/gomdol/v3/flow";
import { complaintInputV3Z, inputErrorV3, typeOf } from "@/lib/gomdol/v3/input";
import type { ClosedKind } from "@/lib/gomdol/v3/make";
import { problemOf, problemsIn } from "@/lib/gomdol/v3/problems";
import { EMPTY_FLOW, OWN, kindStep, startFlow, withPick, type FlowState, type Pick } from "@/lib/gomdol/v3/start";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import { ProblemPicker } from "../ProblemPicker";
import { flowKey, saveComplaint } from "../storage";
import { BriefView, PaperList } from "./Brief";

/**
 * «Гомдол бичих» маягт: асуудлаа сонгоод асуултад нэг нэгээр нь хариулахад бүх бичиг нь бэлэн заалтаас угсарна, AI оролцохгүй.
 * Гэрээ хийсэн маргаанд (`door` signed) төгсгөлд нь гэрээгээ оруулна: AI түүнийг зөвхөн уншиж, заалтуудыг нь олно.
 * Хоёр талын нэр, хаяг, данс энд асуухгүй: бичиг бэлэн болсны дараа хүний өөрийн төхөөрөмж дээр бөглөнө.
 */
export type Closed = Omit<ClosedKind, "refs">;
type Props =
  /** `pick` — нүүр, чатын холбоосоор сонгосон асуудал; `closed` — хууль нь өөрчлөгдөж түр зогссон маргаанууд */
  | { mode: "create"; door?: Door; priceMnt: number; pick?: Pick | null; closed?: readonly Closed[]; papers?: boolean; /** Багцад нь бичиг үлдсэн */ inPass?: boolean }
  /** Админы төлбөргүй туршилт */
  | { mode: "test"; closed?: readonly Closed[] }
  /** Төлсөн бичгээ засах. `initial` null — эхнээс нь; `story` — хуучин маягтад бичсэн түүх нь */
  | { mode: "revise"; door?: Door; token: string; initial: ComplaintInputV3 | null; story?: string; kindFixed: boolean; onDone: () => void; onCancel?: () => void };

function begin(p: Props): { base: FlowState; editing: boolean } {
  if (p.mode !== "revise") return { base: EMPTY_FLOW, editing: false };
  const { initial } = p;
  if (!initial || !flowOf(initial.kind)) return { base: { ...EMPTY_FLOW, situation: p.story ?? "" }, editing: false };
  return { base: { kind: initial.kind, name: initial.name, answers: initial.answers, situation: initial.situation }, editing: complaintInputV3Z.safeParse(initial).success };
}

const inputOf = (s: FlowState, door: Door) => ({ v: 3, door, kind: s.kind ?? "", name: s.name, answers: s.answers, situation: s.situation });

export function Wizard(p: Props) {
  const revise = p.mode === "revise" ? p : null;
  const door: Door = (p.mode !== "test" && p.door) || "none";
  /** Гэрээг нэг л удаа оруулна; файлыг ноорогт хадгалдаггүй */
  const upload = door === "signed" && p.mode === "create";
  const service = door === "signed" ? "margaan" : "gomdol";
  const [pages, setPages] = useState<PageItem[]>([]);
  const closed = p.mode === "revise" ? [] : (p.closed ?? []);
  const [{ base, editing }] = useState(() => begin(p));
  const [consent, setConsent] = useState(p.mode !== "create");
  /** Хэмжилт: асуудлаа сонгоход «эхэлсэн» нэг удаа */
  const started = useRef(false);
  const hitStart = (t: ComplaintType) => {
    if (p.mode !== "create" || started.current) return;
    started.current = true;
    trackStart(service, t);
  };
  const shut = (kind: string | undefined): string | undefined => {
    const c = closed.find((x) => x.kind === kind);
    return c && closedNote(c.from);
  };
  const cardShut = (card: ComplaintType) => {
    const all = problemsIn(card).map((x) => shut(problemOf(x)?.kind));
    return all.every(Boolean) ? all[0] : undefined;
  };

  const steps = (s: FlowState): StepDef[] => {
    const flow = s.kind ? flowOf(s.kind) : null;
    const which = s.ask ? kindStep(s).question : null;
    const error = () => (flow ? (shut(flow.kind.key) ?? null) : "Аль нэгийг нь сонгоорой.");
    return [
      ...(revise?.kindFixed ? [] : [{ id: "type", title: "Ямар асуудал гарсан бэ?", ...(flow ? { row: ["Асуудал", s.name ?? flow.kind.option] as [string, string] } : {}), error: () => (s.ask ? null : error()) }]),
      ...(which ? [{ id: "kind", title: which.label, help: which.help, ...(s.ask === OWN && flow ? { row: [which.short, flow.kind.option] as [string, string] } : {}), error }] : []),
      ...(flow
        ? visibleIn(flow.questions, s.answers).map((q): StepDef => {
            const a = s.answers[q.id];
            // Олон сонголттойг дахин харуулна: нэрнээс нь мэдэгдсэнээс гадна өөр зүйл ч байж болно
            return { id: `q.${q.id}`, title: q.label, help: q.help, row: [q.short, displayAnswer(q, a)], error: () => answerError(q, a), known: q.kind !== "multi" && !!s.known?.includes(q.id) };
          })
        : []),
      { id: "situation", title: flow?.own.label ?? "", help: flow?.own.help, row: ["Таны бичсэн", s.situation.trim()], error: () => (flow ? ownWordsError(s.situation.trim(), flow.own) : null) },
      ...(upload ? [{ id: "contract", title: "Гэрээгээ оруулна уу", help: "Бүх хуудсыг, хавсралттай нь. Зураг эсвэл PDF байж болно.", row: ["Гэрээ", `${pageTotal(pages)} хуудас`] as [string, string], error: () => (pageTotal(pages) ? null : "Гэрээнийхээ хуудсыг оруулаад үргэлжлүүлээрэй.") }] : []),
      { id: REVIEW, title: editing ? "Хариултаа засах" : "Шалгаад илгээх", error: () => null },
    ];
  };

  const f = useStepForm<FlowState>({
    stats: service,
    storeKey: p.mode === "test" ? "ochir-gomdol-v3-test" : flowKey(revise?.token, door),
    base,
    editing,
    counted: p.mode === "create",
    begin: (d) => {
      const draft = d && { step: d.step, state: { ...EMPTY_FLOW, ...d.state, ...(revise?.kindFixed ? { kind: base.kind } : {}) } };
      if (revise) return draft && { ...draft, restored: true, resumed: true };
      const here = new URLSearchParams(window.location.search);
      const pick = p.mode === "create" && (here.has("type") || here.has("name")) ? (p.pick ?? null) : null;
      const at = startFlow({ draft, pick, base });
      const resumed = !!draft && !!at && at.state === draft.state;
      if (resumed) started.current = true;
      else if (pick) hitStart(pick.card ?? "other");
      if (pick) dropQuery();
      if (!at) return null;
      // Оруулсан файл нь ноорогт үлддэггүй: хураангуй дээр зогссон бол гэрээгээ дахин оруулах алхам руу буцна
      const last = upload ? steps(at.state).findIndex((x) => x.id === "contract") : at.step;
      return { ...at, step: Math.min(at.step, last), resumed };
    },
    steps,
  });
  const { state: s, step } = f;
  const review = step.id === REVIEW;
  const flow = s.kind ? flowOf(s.kind) : null;
  const which = useMemo(() => (step.id === "kind" ? kindStep(s) : null), [step.id, s]);
  const q = flow && step.id.startsWith("q.") ? visibleIn(flow.questions, s.answers).find((x) => `q.${x.id}` === step.id) : undefined;
  const parsed = useMemo(() => (review ? complaintInputV3Z.safeParse(inputOf(s, door)) : null), [review, s, door]);
  const brief = useMemo(() => (parsed?.success ? briefOf(parsed.data) : null), [parsed]);

  const pick = (o: Pick) => {
    const to = withPick(s, o);
    f.set(() => to);
    hitStart(o.card ?? (to.kind ? typeOf(to.kind, to.answers) : "other"));
    f.go(1);
  };

  const submit = () => {
    if (!parsed) return;
    if (!parsed.success) return f.fail(inputErrorV3(parsed.error), stepOf(parsed.error));
    const input = parsed.data;
    void f.submit(async (sent) => {
      if (revise) {
        await send(`/api/gomdol/${revise.token}/revise`, input);
        return revise.onDone();
      }
      let body: FormData | object = { ...input, consent: true };
      if (upload) {
        body = new FormData();
        (body as FormData).append("input", JSON.stringify(input));
        (body as FormData).append("consent", "1");
        appendPages(body as FormData, pages);
      }
      const res = await send<{ id: string; token: string }>(p.mode === "create" ? "/api/gomdol" : "/admin/gomdol/test", body);
      if (p.mode === "create") {
        sent();
        trackSubmitted(door === "signed" ? "/margaan" : "/gomdol", "/gomdol/*");
      }
      saveComplaint({ id: res.id, token: res.token, type: input.name, createdAt: new Date().toISOString() });
      location.assign(`/gomdol/${res.token}`);
    });
  };

  return (
    <StepFrame
      f={f}
      label={s.name ?? flow?.kind.option}
      hideNext={step.id === "type" && !s.kind && !s.ask}
      submitText={p.mode === "create" ? (p.inPass ? "Үргэлжлүүлэх" : `Үргэлжлүүлэх — ${group(p.priceMnt)}₮`) : p.mode === "test" ? "Туршилт эхлүүлэх" : editing ? "Хадгалах" : "Бичгээ гаргах — үнэгүй"}
      ready={consent}
      onSubmit={submit}
      onCancel={revise?.onCancel}
      after={p.mode === "create" && <PayNote before />}
    >
      {step.id === "type" && (
        <ProblemPicker
          door={door}
          card={s.ask && s.ask !== OWN ? s.ask : null}
          name={s.name}
          papers={p.mode === "create" && !!p.papers}
          cardOff={cardShut}
          off={(label) => shut(problemOf(label)?.kind)}
          onCard={(card) => pick({ card })}
          onName={(name) => pick({ name })}
        />
      )}
      {which && <QuestionInput q={which.question} value={which.value} off={(o) => shut(which.kindOf(o)) ?? null} onChange={(o) => f.set(() => which.pick(o))} />}
      {q && <QuestionInput key={q.id} q={q} value={s.answers[q.id] ?? ""} onChange={(v) => f.set((x) => ({ ...x, answers: { ...x.answers, [q.id]: v } }))} />}
      {step.id === "situation" && flow && <OwnWords label={flow.own.label} value={s.situation} min={flow.own.min} max={flow.own.max} onChange={(v) => f.set((x) => ({ ...x, situation: v }))} />}

      {step.id === "contract" && <PagePicker items={pages} onChange={setPages} disabled={f.busy} />}

      {review && (
        <>
          <Answered f={f} />
          {parsed && !parsed.success && (
            <p className="rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] text-ink" role="status">
              {inputErrorV3(parsed.error)}
            </p>
          )}
          {brief && (
            <section className="space-y-4 rounded-xl border border-line bg-bg p-4 sm:p-5">
              <h3 className="text-[17px] font-bold text-ink">{editing ? "Таны хэргийн товч" : "Таны хэргийн товч (үнэгүй)"}</h3>
              <BriefView b={brief} />
              <div className="border-t border-line pt-4">
                <h3 className="mb-3 text-[17px] font-bold text-ink">Ямар бичиг гарах вэ</h3>
                <PaperList b={brief} />
                {door === "signed" && <p className="mt-4 text-[15px] leading-relaxed">Үүнээс гадна гэрээг тань уншиж, хуультай зөрсөн, танд эрсдэлтэй заалтыг тайлагнана. Гэрээнийхээ аль заалтыг бичигтээ оруулахаа өөрөө сонгоно.</p>}
              </div>
              {!editing && <p className="text-[14px] leading-relaxed text-muted">Бичиг бүр хуулийн үндэслэл, тайлбар, дараа нь юу хийх зааварчилгаатай. Нөхцөлөө 30 хоног үнэгүй засаж болно.</p>}
            </section>
          )}
          {p.mode === "create" && (
            <label className="flex items-start gap-3 text-[15px] leading-relaxed">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <Link href="/terms#gomdol" className="link" target="_blank">
                  Үйлчилгээний нөхцөл
                </Link>
                ,{" "}
                <Link href="/privacy#gomdol" className="link" target="_blank">
                  нууцлалын бодлогыг
                </Link>{" "}
                зөвшөөрч байна. Бичгийг өгөхөөсөө өмнө өөрөө уншиж, шалгана.
              </span>
            </label>
          )}
        </>
      )}
    </StepFrame>
  );
}
