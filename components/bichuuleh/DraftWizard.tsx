"use client";

import Link from "next/link";
import { Suspense, use, useMemo, useRef, useState } from "react";
import { trackStart, trackSubmitted } from "@/components/stats/track";
import { QuestionInput } from "@/components/wizard/Question";
import { Answered, OwnWords, REVIEW, StepFrame, dropQuery, send, stepOf, useStepForm, type StepDef } from "@/components/wizard/StepForm";
import { PayNote } from "../PayNote";
import { buildContract, context } from "@/lib/bichuuleh/build";
import { isPaper, typeLabel } from "@/lib/bichuuleh/catalog";
import { answerError, draftInputError, draftInputZ, ownStep, situationError, visibleDraftQuestions } from "@/lib/bichuuleh/input";
import { NONE } from "@/lib/bichuuleh/multi";
import { ownNotes } from "@/lib/bichuuleh/own";
import { displayAnswer } from "@/lib/bichuuleh/questions";
import { contractDef } from "@/lib/bichuuleh/defs";
import { defReady, loadDef } from "@/lib/bichuuleh/load";
import { closedNote, group } from "@/lib/bichuuleh/text";
import { startDraft, withDraftType, type Preset, type WizardState as State } from "@/lib/bichuuleh/start";
import type { DraftInput, DraftType } from "@/lib/bichuuleh/types";
import { NAME_MAX, cleanName, nameError } from "@/lib/pick";
import { TypePicker, type Closed } from "./TypePicker";
import { saveDraft, wizardKey } from "./storage";

/**
 * Гэрээний нөхцөлийг асуулт бүр тусдаа дэлгэцэнд асууна. Нэр, регистр, хаяг, данс энд асуухгүй —
 * гэрээ бэлэн болсны дараа хүний өөрийн төхөөрөмж дээр бөглөнө (DetailsForm).
 */
const EMPTY: State = { type: null, answers: {}, situation: "" };

type Props =
  /** `preset` — нүүр, холбоосоос сонгосон бичиг (?type=); `closed` — хууль нь өөрчлөгдөж түр зогссон төрлүүд */
  | { mode: "create"; priceMnt: number; preset?: Preset | null; closed?: readonly Closed[]; /** Багцад нь бичиг үлдсэн */ inPass?: boolean }
  /** Админы төлбөргүй туршилт */
  | { mode: "test"; closed?: readonly Closed[] }
  /** Төлсөн бичгээ засах. `initial` null — бөглөсөн мэдээлэл нь устсан тул эхнээс нь */
  | { mode: "revise"; token: string; type: DraftType; initial: DraftInput | null; onDone: () => void; onCancel?: () => void };

/** Маягтын эхлэл: төлсөн бичгийн төрөл солигдохгүй; бүрэн бөглөгдсөн бол шууд хураангуйгаас */
function begin(p: Props): { base: State; fixed: DraftType | null; editing: boolean } {
  if (p.mode !== "revise") return { base: EMPTY, fixed: null, editing: false };
  const { initial, type } = p;
  const fixed = initial?.type ?? (type === "free" ? null : type);
  const base: State = { type: fixed, answers: initial?.answers ?? {}, ...(initial?.name ? { name: initial.name } : {}), situation: initial?.situation ?? "" };
  return { base, fixed, editing: !!initial && draftInputZ.safeParse(initial).success };
}

/** Сонгосон төрлийн заалтууд татагдтал */
const Loading = () => (
  <p className="card p-5 text-[15px] text-muted sm:p-6" role="status">
    Ачаалж байна…
  </p>
);

export function DraftWizard(p: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Wizard {...p} />
    </Suspense>
  );
}

function Wizard(p: Props) {
  const revise = p.mode === "revise" ? p : null;
  const closed = p.mode === "revise" ? [] : (p.closed ?? []);
  const [{ base, fixed, editing }] = useState(() => begin(p));
  const [consent, setConsent] = useState(p.mode !== "create");
  /** Сонгосон төрлийн заалтыг татаж байна */
  const [fetching, setFetching] = useState(false);
  /** Хэмжилт: төрлөө сонгоход «эхэлсэн» нэг удаа */
  const started = useRef(false);
  const hitStart = (t: DraftType) => {
    if (p.mode !== "create" || started.current) return;
    started.current = true;
    trackStart("bichuuleh", t);
  };
  /** `about` — маргааны төрөл: тухайн маргааны хууль нь зогссон бол сонгуулахгүй */
  const shut = (type: DraftType, option: string) => {
    const c = closed.find((x) => x.type === type && x.about === option);
    return c ? closedNote(c.from) : null;
  };

  const steps = (s: State): StepDef[] => {
    // Тодорхойлолт нь татагдаж дуусаагүй үед төрөлгүй мэт: доор `use(loadDef())` хүлээгээд дахин зурна
    const type = s.type && defReady(s.type) ? s.type : null;
    const def = type ? contractDef(type) : null;
    const own = type ? ownStep(type) : null;
    return [
      ...(fixed ? [] : [{ id: "type", title: "Ямар гэрээ, бичиг хэрэгтэй вэ?", error: () => (type ? null : "Төрлөө сонгоорой.") }]),
      ...(def?.named
        ? [
            {
              id: "name",
              title: def.named.label,
              row: ["Нэр", cleanName(s.name ?? "") || "—"] as [string, string],
              error: () => (cleanName(s.name ?? "").length < 3 ? "Нэрийг нь товч бичээрэй." : nameError(s.name ?? "")),
            },
          ]
        : []),
      ...(type
        ? visibleDraftQuestions(type, s.answers).map((q): StepDef => {
            const a = s.answers[q.id];
            return { id: `q.${q.id}`, title: q.label, help: q.help, row: [q.short, displayAnswer(q, a)], error: () => answerError(q, a) ?? (q.id === "about" && a ? shut(type, a) : null) };
          })
        : []),
      {
        id: "situation",
        title: own?.label ?? "",
        help: own?.help,
        row: [own?.min ? "Таны бичсэн" : "Нэмэлт тохиролцоо", s.situation.trim() || NONE],
        error: () => (type ? situationError(s.situation, type) : null),
      },
      { id: REVIEW, title: editing ? (type && isPaper(type) ? "Бичгээ засах" : "Гэрээний нөхцөлөө засах") : "Шалгаад илгээх", error: () => null },
    ];
  };

  const f = useStepForm<State>({
    stats: "bichuuleh",
    storeKey: p.mode === "test" ? "ochir-bichuuleh-test" : wizardKey(revise?.token),
    base,
    editing,
    counted: p.mode === "create",
    begin: (d) => {
      const draft = d && { step: d.step, state: { ...EMPTY, ...d.state, ...(fixed ? { type: fixed } : {}) } };
      if (revise) return draft && { ...draft, restored: true, resumed: true };
      // Хаягт нь байгаа үед л: буцах товчоор ирэхэд хуучин ?type= дараа нь сольсон төрлийг дарахгүй
      const preset = p.mode === "create" && new URLSearchParams(window.location.search).has("type") ? (p.preset ?? null) : null;
      const at = startDraft({ draft, preset, base });
      const resumed = !!draft && (!preset || draft.state.type === preset.type);
      if (resumed) started.current = true;
      else if (preset) hitStart(preset.type);
      if (preset) dropQuery();
      return at && { ...at, resumed };
    },
    steps,
    onNext: (s) => s.type && hitStart(s.type),
  });
  const { state: s, step } = f;
  // Сонгосон төрлийн заалтууд татагдтал хүлээнэ. Үргэлж дуудна: lib/bichuuleh/load.ts
  use(loadDef(s.type));
  const review = step.id === REVIEW;

  const def = s.type ? contractDef(s.type) : null;
  const own = s.type ? ownStep(s.type) : null;
  const paper = !!s.type && isPaper(s.type);
  const q = step.id.startsWith("q.") && s.type ? visibleDraftQuestions(s.type, s.answers).find((x) => `q.${x.id}` === step.id) : undefined;
  const parsed = useMemo(() => (review && s.type ? draftInputZ.safeParse({ v: 1, type: s.type, answers: s.answers, name: s.name, situation: s.situation }) : null), [review, s]);
  const plan = useMemo(() => (parsed?.success ? buildContract(parsed.data) : null), [parsed]);
  /** Хүний өөрийн үг гэрээнд яаж орох, хуулиар болохгүй зүйл байгаа эсэх */
  const mine = useMemo(() => (parsed?.success ? context(parsed.data).own : []), [parsed]);
  const cautions = useMemo(() => (paper ? [] : ownNotes(mine)), [paper, mine]);

  const choose = (o: Preset) => {
    f.set((x) => {
      const y = withDraftType(x, o);
      if (o.name || !y.name) return y;
      // Жагсаалтаас өөр нэр сонгосон: өмнөх нэр нь үлдэхгүй
      const rest = { ...y };
      delete rest.name;
      return rest;
    });
    hitStart(o.type);
    // Нэрээ аль хэдийн бичсэн бол дахин асуухгүй
    f.go(o.name && contractDef(o.type).named ? 2 : 1);
  };
  /** Төрлийн заалтыг татаж дуусаад дараагийн алхам руу: татаж байх зуур жагсаалт хэвээрээ харагдана */
  const pick = (o: Preset) => {
    if (defReady(o.type)) return choose(o);
    setFetching(true);
    loadDef(o.type)
      .then(() => choose(o))
      .catch(() => f.fail("Сүлжээ тасарлаа. Төрлөө дахин сонгоорой."))
      .finally(() => setFetching(false));
  };
  const answer = (id: string, v: string) => f.set((x) => ({ ...x, answers: { ...x.answers, [id]: v } }));

  const submit = () => {
    if (!parsed) return;
    if (!parsed.success) return f.fail(draftInputError(parsed.error), stepOf(parsed.error));
    const input = parsed.data;
    void f.submit(async (sent) => {
      if (revise) {
        await send(`/api/bichuuleh/${revise.token}/revise`, input);
        return revise.onDone();
      }
      const res = await send<{ id: string; token: string }>(p.mode === "create" ? "/api/bichuuleh" : "/admin/bichuuleh/test", { ...input, consent: true });
      if (p.mode === "create") {
        sent();
        trackSubmitted("/geree-bichuuleh", "/geree-bichuuleh/*");
      }
      saveDraft({ id: res.id, token: res.token, type: typeLabel(input.type), createdAt: new Date().toISOString() });
      location.assign(`/geree-bichuuleh/${res.token}`);
    });
  };

  return (
    <StepFrame
      f={f}
      label={s.type ? (step.id !== "name" && cleanName(s.name ?? "")) || typeLabel(s.type) : undefined}
      nextText={step.id === "situation" && !own?.min && !s.situation.trim() ? "Алгасах" : "Цааш"}
      hideNext={step.id === "type" && !s.type}
      submitText={p.mode === "create" ? (p.inPass ? "Үргэлжлүүлэх" : `Үргэлжлүүлэх — ${group(p.priceMnt)}₮`) : p.mode === "test" ? "Туршилт эхлүүлэх" : editing ? "Хадгалах" : "Бичгээ гаргах — үнэгүй"}
      ready={consent}
      onSubmit={submit}
      onCancel={revise?.onCancel}
      after={p.mode === "create" && <PayNote before />}
    >
      {step.id === "type" && <TypePicker type={s.type} name={s.name} closed={closed} onPick={pick} />}
      {fetching && (
        <p className="text-[15px] text-muted" role="status">
          Ачаалж байна…
        </p>
      )}

      {step.id === "name" && (
        <input
          className="field"
          aria-label={def!.named!.label}
          value={s.name ?? ""}
          maxLength={NAME_MAX + 1}
          autoComplete="off"
          placeholder={def!.named!.placeholder}
          onChange={(e) => f.set((x) => ({ ...x, name: e.target.value }))}
        />
      )}

      {q && <QuestionInput key={q.id} q={q} value={s.answers[q.id] ?? ""} off={q.id === "about" ? (o) => shut(s.type!, o) : undefined} onChange={(v) => answer(q.id, v)} />}

      {step.id === "situation" && def && own && (
        <OwnWords label={own.label} value={s.situation} min={own.min} max={own.max} examples={def.situationExamples} onChange={(v) => f.set((x) => ({ ...x, situation: v }))} />
      )}

      {review && (
        <>
          <Answered f={f} />
          {parsed && !parsed.success && (
            <p className="rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] text-ink" role="status">
              {draftInputError(parsed.error)}
            </p>
          )}
          {!!cautions.length && (
            <section className="rounded-xl border border-accent/50 bg-accent-soft p-4 text-[15px] text-ink" role="status">
              <h3 className="font-semibold">Таны бичсэн нөхцөлд анхаарах зүйл</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {cautions.map((c) => (
                  <li key={c.text}>{c.text}</li>
                ))}
              </ul>
            </section>
          )}
          {plan && !editing && (
            <section className="rounded-xl border border-line bg-bg p-4 text-[15px]">
              <h3 className="font-semibold text-ink">{paper ? "Юу авах вэ" : "Таны гэрээнд орох зүйл"}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {paper ? (
                  <>
                    <li>Гарын үсэг зурахад бэлэн бичиг, PDF</li>
                    <li>Таны бичсэн үг өөрчлөгдөхгүй, өөрийнх тань үгээр орно</li>
                    <li>Хуулийн үндэслэл, legalinfo.mn дээрх албан бичвэрээрээ</li>
                  </>
                ) : (
                  plan.sections.map((x) => (
                    <li key={x.no}>
                      {x.heading}
                      {x.clauses.some((c) => c.key === "own1") && (
                        <ul className="mt-1 list-none space-y-1 border-l-2 border-line pl-3 text-[14px]">
                          {mine.map((t, k) => (
                            <li key={k}>«{t}»</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))
                )}
                {plan.attachments.map((x) => (
                  <li key={x.no}>
                    Хавсралт {x.no}: {x.title}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[14px] text-muted">
                Хажууд нь энгийн тайлбар, анхаарах зүйл, гарын үсэг зурахаас өмнөх жагсаалт хамт очно. Дараа нь нөхцөлөө 30 хоног үнэгүй засаж болно.
              </p>
            </section>
          )}
          {p.mode === "create" && (
            <label className="flex items-start gap-3 text-[15px] leading-relaxed">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <Link href="/terms#geree-bichuuleh" className="link" target="_blank">
                  Үйлчилгээний нөхцөл
                </Link>
                ,{" "}
                <Link href="/privacy#geree-bichuuleh" className="link" target="_blank">
                  нууцлалын бодлогыг
                </Link>{" "}
                зөвшөөрч байна. {paper ? "Бичгийг" : "Гэрээг"} гарын үсэг зурахаасаа өмнө өөрөө уншиж, шалгана.
              </span>
            </label>
          )}
        </>
      )}
    </StepFrame>
  );
}
