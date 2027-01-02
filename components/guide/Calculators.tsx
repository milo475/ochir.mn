"use client";

import { useState, type ReactNode } from "react";
import { tg } from "@/data/prices";
import { dayMn } from "@/lib/bichuuleh/text";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { parseMoney } from "@/lib/gomdol/v2/money";
import { CALC_NAMES, DEADLINES, deadlineCalc, EXTRA_WORK, feeCalc, overtimeCalc, PENALTY_DAY_MAX, penaltyCalc, severanceCalc, TENURES, wagePenaltyCalc, type Calc, type Deadline, type ExtraWork, type Tenure } from "@/lib/guide/calc";
import { Law } from "../laws/Law";

const num = (s: string): number => {
  const t = s.replace(",", ".").trim();
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
};
const int = (s: string): number => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);
const comma = (n: number): string => String(n).replace(".", ",");

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-[15px] font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-[13px] leading-snug text-muted">{hint}</p>}
    </div>
  );
}
const input = "field mt-1.5 h-12 text-[16px]";

function Result({ children, empty }: { children: ReactNode; empty: string }) {
  return (
    <output aria-live="polite" className="mt-5 block rounded-xl bg-ink p-5 text-surface">
      {children || <span className="text-[15px] leading-relaxed text-surface/85">{empty}</span>}
    </output>
  );
}
const Big = ({ label, value }: { label: string; value: string }) => (
  <>
    <span className="block text-[14px] text-surface/75">{label}</span>
    <span className="mt-0.5 block text-[clamp(28px,8vw,40px)] font-bold leading-tight tracking-tight text-accent">{value}</span>
  </>
);
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-[14px] leading-relaxed text-surface/85">{children}</p>;

function Fee() {
  const [raw, setRaw] = useState("5 000 000");
  const r = feeCalc(parseMoney(raw) ?? NaN);
  return (
    <>
      <Field id="c-fee" label="Хэдэн төгрөг нэхэх вэ?">
        <input id="c-fee" className={input} inputMode="numeric" autoComplete="off" maxLength={24} value={raw} onChange={(e) => setRaw(e.target.value)} />
      </Field>
      <Result empty="Дүнгээ тоогоор бичээрэй.">
        {r && (
          <>
            <Big label="Улсын тэмдэгтийн хураамж" value={tg(r.feeMnt)} />
            <Note>
              {r.size === "small"
                ? "Гэрээний төлбөр, цалин, хохирол зэрэг мөнгөн нэхэмжлэл бол бага дүнтэй тул тусгайлсан (хурдан) журмаар шийдэгдэх хэмжээнд байна."
                : r.size === "big"
                  ? "Энэ дүн тусгайлсан (хурдан) журмын дээд хэмжээнээс их тул ердийн журмаар шийдэгдэнэ."
                  : `Тусгайлсан (хурдан) журмын дээд хэмжээ нь хөдөлмөрийн хөлсний доод хэмжээг 20 дахин нэмсэн дүн. Доод хэмжээний талаар маргаантай байгаа тул энэ нь ${r.limits.map(tg).join(" эсвэл ")} байна. Таны дүн хоёрын хооронд байгаа тул аль журмаар шийдэхийг шүүхээс лавлаарай.`}
            </Note>
            <Note>Мөнгөөр үнэлэх боломжгүй нэхэмжлэлийн хураамж {tg(70_200)}. Эцсийн дүнг шүүх тогтооно.</Note>
          </>
        )}
      </Result>
    </>
  );
}

function Penalty() {
  const [owed, setOwed] = useState("");
  const [rate, setRate] = useState("");
  const [days, setDays] = useState("");
  const r = penaltyCalc(parseMoney(owed) ?? NaN, num(rate), int(days));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="c-p-owed" label="Төлөөгүй дүн">
          <input id="c-p-owed" className={input} inputMode="numeric" autoComplete="off" maxLength={24} placeholder="1 000 000" value={owed} onChange={(e) => setOwed(e.target.value)} />
        </Field>
        <Field id="c-p-rate" label="Гэрээнд бичсэн хоногийн хувь">
          <input id="c-p-rate" className={input} inputMode="decimal" autoComplete="off" maxLength={6} placeholder="0,3" value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <Field id="c-p-days" label="Хоцорсон хоног">
          <input id="c-p-days" className={input} inputMode="numeric" autoComplete="off" maxLength={5} placeholder="30" value={days} onChange={(e) => setDays(e.target.value)} />
        </Field>
      </div>
      <Result empty="Гурван тоогоо бичээрэй. Алдангийг гэрээнд бичгээр тохирсон үед л шаардаж болдог.">
        {r && (
          <>
            <Big label="Алдангийн дээд хэмжээ" value={tg(r.penaltyMnt)} />
            {r.rateCut && <Note>Гэрээнд {comma(num(rate))} хувь гэсэн ч хуулиар алданги хоногт {comma(PENALTY_DAY_MAX)} хувиас хэтрэхгүй тул {comma(PENALTY_DAY_MAX)} хувиар тооцлоо.</Note>}
            {r.capped && <Note>Анзын нийт дүн төлөөгүй дүнгийн 50 хувиас хэтэрч болохгүй тул {tg(r.capMnt)}-өөр хязгаарлав.</Note>}
            <Note>Гэрээнд алданги тохироогүй бол алданги биш, учирсан хохирлоо шаардана. Хэмжээ нь илт их бол шүүх багасгаж болно.</Note>
          </>
        )}
      </Result>
    </>
  );
}

function Wage() {
  const [wage, setWage] = useState("");
  const [days, setDays] = useState("");
  const r = wagePenaltyCalc(parseMoney(wage) ?? NaN, int(days));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="c-w-wage" label="Олгоогүй цалин хөлс">
          <input id="c-w-wage" className={input} inputMode="numeric" autoComplete="off" maxLength={24} placeholder="1 500 000" value={wage} onChange={(e) => setWage(e.target.value)} />
        </Field>
        <Field id="c-w-days" label="Хоцорсон хоног" hint="Цалин олгох тогтсон өдрөөс хойш">
          <input id="c-w-days" className={input} inputMode="numeric" autoComplete="off" maxLength={5} placeholder="20" value={days} onChange={(e) => setDays(e.target.value)} />
        </Field>
      </div>
      <Result empty="Хоёр тоогоо бичээрэй.">
        {r && (
          <>
            <Big label="Цалин хоцроосны алданги" value={tg(r.penaltyMnt)} />
            <Note>Хоцорсон хоног тутамд олговол зохих цалин хөлсний 0,3 хувь. Гэрээнд бичээгүй ч хуулиар тооцно.</Note>
            {r.capped && <Note>Иргэний хуулиар анзын нийт дүн үүргийн дүнгийн 50 хувиас хэтрэхгүй гэсэн ерөнхий хязгаартай тул {tg(r.capMnt)}-өөр хязгаарлаж тооцов.</Note>}
          </>
        )}
      </Result>
    </>
  );
}

function Severance() {
  const [wage, setWage] = useState("");
  const [tenure, setTenure] = useState<Tenure>("half");
  const r = severanceCalc(parseMoney(wage) ?? NaN, tenure);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="c-s-wage" label="Сарын үндсэн цалин">
          <input id="c-s-wage" className={input} inputMode="numeric" autoComplete="off" maxLength={24} placeholder="1 500 000" value={wage} onChange={(e) => setWage(e.target.value)} />
        </Field>
        <Field id="c-s-tenure" label="Тэр байгууллагад ажилласан хугацаа">
          <select id="c-s-tenure" className={input} value={tenure} onChange={(e) => setTenure(e.target.value as Tenure)}>
            {TENURES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Result empty="Үндсэн цалингаа бичээрэй.">
        {r &&
          (r.months === 0 ? (
            <Note>Зургаан сар хүрээгүй ажилласан бол хуульд тэтгэмжийн доод хэмжээ заагаагүй. Хөдөлмөрийн гэрээ, хамтын гэрээндээ заасан эсэхийг үзээрэй.</Note>
          ) : (
            <>
              <Big label={`Тэтгэмжийн доод хэмжээ (${r.months} сарын үндсэн цалин)`} value={tg(r.minMnt)} />
              <Note>Энэ нь доод хэмжээ: хөдөлмөрийн гэрээ, хамтын гэрээгээр илүү тогтоосон байж болно.</Note>
              <Note>
                Тэтгэмжийг ажил олгогчийн санаачилгаар зарим үндэслэлээр (орон тоо хасагдсан, байгууллага татан буугдсан, мэргэжил, ур чадвар, эрүүл мэндээр тэнцээгүй зэрэг) харилцаа цуцлагдсан, мөн өндөр насны тэтгэвэрт гарсан үед олгодог. Сахилгын
                зөрчлөөр халагдсан, өөрийн хүсэлтээр гарсан үед хамаарахгүй. Яг аль үндэслэлд хамаарахыг доорх заалтаас уншаарай.
              </Note>
            </>
          ))}
      </Result>
    </>
  );
}

function Overtime() {
  const [hourly, setHourly] = useState("");
  const [hours, setHours] = useState("");
  const [kind, setKind] = useState<ExtraWork>("over");
  const r = overtimeCalc(parseMoney(hourly) ?? NaN, num(hours), kind);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="c-o-kind" label="Хэзээ ажилласан">
          <select id="c-o-kind" className={input} value={kind} onChange={(e) => setKind(e.target.value as ExtraWork)}>
            {EXTRA_WORK.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="c-o-hourly" label="Нэг цагийн дундаж цалин хөлс">
          <input id="c-o-hourly" className={input} inputMode="numeric" autoComplete="off" maxLength={24} placeholder="10 000" value={hourly} onChange={(e) => setHourly(e.target.value)} />
        </Field>
        <Field id="c-o-hours" label="Ажилласан цаг">
          <input id="c-o-hours" className={input} inputMode="decimal" autoComplete="off" maxLength={6} placeholder="8" value={hours} onChange={(e) => setHours(e.target.value)} />
        </Field>
      </div>
      <Result empty="Цагийн хөлс, ажилласан цагаа бичээрэй.">
        {r && (
          <>
            <Big label={`Доод хэмжээ (дундаж цалин хөлсийг ${comma(r.times)} дахин)`} value={tg(r.minMnt)} />
            <Note>Нөхөн амруулаагүй үед олгоно. Шөнийн цагт давхцсан бол шөнийн нэмэгдэл дээр нь нэмэгдэнэ. Ээлжээр ажилладаг бол амралтын, баярын өдрийн нэмэгдэл хамаарахгүй байж болно.</Note>
          </>
        )}
      </Result>
    </>
  );
}

function DeadlineCalc({ today }: { today: string }) {
  const [kind, setKind] = useState<Deadline>("appeal");
  const [from, setFrom] = useState("");
  const k = DEADLINES.find((x) => x.id === kind)!;
  const r = deadlineCalc(kind, from, today);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="c-d-kind" label="Ямар хугацаа вэ?">
          <select id="c-d-kind" className={input} value={kind} onChange={(e) => setKind(e.target.value as Deadline)}>
            {DEADLINES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="c-d-from" label={k.from}>
          <input id="c-d-from" type="date" className={input} max={today} value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
      </div>
      <Result empty={from > today ? "Өнгөрсөн, эсвэл өнөөдрийн огноо сонгоно уу." : "Огноогоо сонгоно уу."}>
        {r && (
          <>
            <Big label={`${r.days} хоногийн хугацааны сүүлийн өдөр`} value={dayMn(r.last)} />
            <Note>{r.left < 0 ? `Тооцоогоор энэ хугацаа ${-r.left} хоногийн өмнө өнгөрсөн. Хүндэтгэн үзэх шалтгаантай бол хугацаа сэргээлгэх хүсэлт гаргаж болдог.` : r.left === 0 ? "Өнөөдөр сүүлийн өдөр." : `Өнөөдрөөс ${r.left} хоног үлдсэн.`}</Note>
            {r.weekend && r.left >= 0 && <Note>Сүүлийн өдөр амралтын өдөр таарч байна. Алдахгүйн тулд {dayMn(r.safe)} багтааж өгөөрэй.</Note>}
            <Note>Хугацааг дараагийн өдрөөс нь тоолдог. Нийтээр амрах баярын өдрийг энд тооцоогүй. Сүүлийн өдрийг хүлээлгүй эрт өгөх нь найдвартай.</Note>
          </>
        )}
      </Result>
    </>
  );
}

/** Тогтсон томьёоны тооцоолуурууд. `laws` — тооцоолуур бүрийн тулгуурласан заалт, албан бичвэрээрээ; хууль нь өөрчлөгдсөн тооцоолуур `shown`-д байхгүй */
export function Calculators({ shown, laws, today }: { shown: readonly Calc[]; laws: Record<string, { ref: string; law: VerifiedLawRef }[]>; today: string }) {
  const [tab, setTab] = useState<Calc>(shown[0] ?? "fee");
  if (!shown.length) return null;
  return (
    <div className="card p-5 sm:p-6">
      <div role="tablist" aria-label="Тооцоолуур" className="flex flex-wrap gap-2">
        {shown.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            id={`calc-tab-${c}`}
            aria-selected={tab === c}
            aria-controls="calc-panel"
            onClick={() => setTab(c)}
            className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold transition-colors ${tab === c ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
          >
            {CALC_NAMES[c]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="calc-panel" aria-labelledby={`calc-tab-${tab}`} className="mt-5">
        {tab === "fee" && <Fee />}
        {tab === "penalty" && <Penalty />}
        {tab === "wage" && <Wage />}
        {tab === "severance" && <Severance />}
        {tab === "overtime" && <Overtime />}
        {tab === "deadline" && <DeadlineCalc today={today} />}
        <div className="mt-4">
          <p className="text-[14px] font-semibold text-ink">Тооцоонд тулгуурласан хуулийн заалт</p>
          {(laws[tab] ?? []).map((l) => (
            <Law key={l.ref} law={l.law} cite={l.ref} />
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">Таны бичсэн тоо хөтөч дээр тань тооцогдоно, хаашаа ч илгээгдэхгүй. Татвар, шимтгэлийг тооцоогүй.</p>
      </div>
    </div>
  );
}
