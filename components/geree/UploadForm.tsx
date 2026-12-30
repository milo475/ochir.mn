"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { priceForPages, tierLabels, type Pricing } from "@/lib/geree/price";
import { missingBeforePay } from "@/lib/geree/ready";
import { CONTEXT_LIMITS, CONTRACT_SIDES } from "@/lib/geree/context";
import { CHECK_CARDS, CHECK_GROUPS, checkTypeOf } from "@/lib/geree/options";
import { CONTRACT_TYPE_LABEL, type ContractType } from "@/lib/geree/types";
import { OptionPicker } from "../pick/OptionPicker";
import { PayNote } from "../PayNote";
import { PagePicker, appendPages, pageTotal, type PageItem } from "./PagePicker";
import { trackStart, trackSubmitted, useFormSteps } from "@/components/stats/track";
import { saveCheck } from "./storage";

const chip = (on: boolean) =>
  `min-h-[44px] rounded-full border px-4 text-[15px] font-semibold transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`;
const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

/** /geree — төрөл сонгох → (GEREE_V2: 4 асуулт) → хуудас оруулах → зөвшөөрөл → төлөх */
export function UploadForm({ pricing, ask = false, initialType = null, inPass = false }: { pricing: Pricing; ask?: boolean; initialType?: ContractType | null; /** Багцад нь бичиг үлдсэн */ inPass?: boolean }) {
  const [type, setType] = useState<ContractType | null>(initialType);
  /** Жагсаалтаас сонгосон, эсвэл хүний өөрийнх нь бичсэн нэр; түгээмэл төрөл дарсан бол хоосон */
  const [kind, setKind] = useState("");
  const [picking, setPicking] = useState(!initialType);
  const chosen = useRef<HTMLButtonElement>(null);
  /** Хэмжилт: гэрээний төрөл анх сонгоход «эхэлсэн» нэг удаа */
  const started = useRef(false);
  const hitStart = (t: ContractType) => {
    if (started.current) return;
    started.current = true;
    trackStart("geree", t);
  };
  // Нүүрнээс төрлөө сонгоод ирсэн бол аль хэдийн эхэлсэн
  useEffect(() => {
    if (initialType) hitStart(initialType);
  }, [initialType]);
  const [party, setParty] = useState("");
  const [partyKind, setPartyKind] = useState<"org" | "person" | "">("");
  const [side, setSide] = useState("");
  const [amount, setAmount] = useState("");
  const [worry, setWorry] = useState("");
  const [items, setItems] = useState<PageItem[]>([]);
  const [infoOk, setInfoOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing = missingBeforePay({ type: !!type, pages: items.length, infoOk, termsOk });
  const ready = missing.length === 0 && !busy;
  // 1–10 хуудас 15 000₮, 11–20 хуудас 20 000₮ — PDF, зургийг хуудасны тоогоор адил
  const price = priceForPages(pageTotal(items), pricing);
  const tiers = tierLabels(pricing);
  // Хэмжилт: нэг хуудсанд байгаа ч дутуу байгаа эхний зүйл нь «алхам»
  const stage = !type ? 0 : !items.length ? 1 : !(infoOk && termsOk) ? 2 : 3;
  const steps = useFormSteps("geree", ["type", "pages", "consent", "pay"][stage]!, stage, true);
  /** «Таны байдал» хэсэг төрлөө сонгосны дараа л гарна — дугаар алгасахгүй */
  const asking = ask && !!type;

  const pick = (t: ContractType, name = "") => {
    hitStart(t);
    if (t !== type) setSide("");
    setType(t);
    setKind(name);
    setPicking(false);
    // Жагсаалт хаагдахад гарын удирдлага, дэлгэц уншигч байраа алдахгүй
    requestAnimationFrame(() => {
      chosen.current?.focus({ preventScroll: true });
      chosen.current?.closest("section")?.scrollIntoView({ block: "start" });
    });
  };

  async function submit() {
    if (!ready || !type) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("type", type);
      form.append("kind", kind);
      form.append("consent", "1");
      if (ask) {
        form.append("party", party);
        form.append("partyKind", partyKind);
        form.append("side", side);
        form.append("amount", amount);
        form.append("worry", worry);
      }
      appendPages(form, items);
      const r = await fetch("/api/geree", { method: "POST", body: form });
      const body = (await r.json().catch(() => ({}))) as { id?: string; token?: string; error?: string; priceMnt?: number };
      if (!r.ok || !body.id || !body.token) throw new Error(body.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      saveCheck({ id: body.id, token: body.token, type: kind || CONTRACT_TYPE_LABEL[type], createdAt: new Date().toISOString() });
      steps.finish();
      trackSubmitted("/geree", "/geree/*");
      // Үнийг сервер тогтооно. Товчин дээрхээс өөр бол төлбөр рүү шууд оруулахгүй — шалгалтын хуудас бодит үнийг харуулна.
      // Багцтай хүн багцаасаа эхлүүлэх үү, төлөх үү гэдгээ тэнд сонгоно
      if (inPass || body.priceMnt !== price) return location.assign(`/geree/${body.token}`);
      const p = await fetch(`/api/geree/${body.token}/pay`, { method: "POST" });
      const pay = (await p.json().catch(() => ({}))) as { url?: string };
      // Төлбөрийн хуудас үүсэхгүй бол шалгалтын хуудсанд «Төлөх» товч бий
      location.assign(p.ok && pay.url ? pay.url : `/geree/${body.token}`);
    } catch (e) {
      steps.block("pay");
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="kind-h" className="scroll-mt-24">
        <h2 id="kind-h" className="text-lg font-bold text-ink">
          1. Ямар гэрээ вэ?
        </h2>
        {type && !picking ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-ink bg-bg px-4 py-3">
            <p className="min-w-0 break-words text-[16px] font-semibold text-ink">{kind || CONTRACT_TYPE_LABEL[type]}</p>
            <button ref={chosen} type="button" className="link min-h-[44px] shrink-0 text-[15px]" aria-label="Гэрээний төрлөө солих" onClick={() => setPicking(true)}>
              Солих
            </button>
          </div>
        ) : (
          <div className="mt-3">
            <OptionPicker
              id="check-name"
              intro="Ямар ч гэрээ шалгуулж болно. Нэрийг нь өөрөө бичээрэй, эсвэл доороос сонгоорой."
              placeholder="Жишээ: машин түрээслэх гэрээ"
              action="Сонгох"
              ask="Ямар гэрээ болохыг бичээрэй."
              hitsNote="Аль нь ч биш бол дээрх «Сонгох» товчийг дараарай. Таны бичсэн нэрээр шалгана."
              noneNote="Жагсаалтад ийм гэрээ алга. Зүгээр ээ, «Сонгох» товчийг дараарай. AI гэрээг тань уншаад холбогдох хуулийг нь өөрөө олно."
              cards={CHECK_CARDS}
              cardsTitle="Түгээмэл"
              groups={CHECK_GROUPS}
              groupsTitle="Бүх гэрээ, сэдвээр"
              chosenCard={kind ? null : type}
              chosen={(o) => o.label === kind}
              onCard={(k) => pick(k as ContractType)}
              onOption={(o) => pick(o.type, o.label)}
              onOwn={(name) => pick(checkTypeOf(name), name)}
            />
          </div>
        )}
      </section>

      {ask && type && (
        <fieldset className="space-y-4">
          <legend className="text-lg font-bold text-ink">2. Таны байдал</legend>
          <p className="text-[14px] leading-relaxed text-muted">Хүсвэл хариулаарай. Хариулбал AI гэрээг таны талаас, таны санаа зовсон зүйл рүү төвлөрч шалгана.</p>
          <label className="block">
            <span className="text-[15px] font-semibold">Хэнтэй гэрээ байгуулах гэж байна вэ?</span>
            <input className="field mt-1" value={party} maxLength={CONTEXT_LIMITS.party} placeholder="Компани эсвэл хүний нэр" onChange={(e) => setParty(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            {([["org", "Байгууллага"], ["person", "Хувь хүн"]] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={partyKind === k} onClick={() => setPartyKind(partyKind === k ? "" : k)} className={chip(partyKind === k)}>
                {l}
              </button>
            ))}
          </div>
          <div>
            <span className="text-[15px] font-semibold">Та аль тал нь вэ?</span>
            {CONTRACT_SIDES[type].length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {CONTRACT_SIDES[type].map((x) => (
                  <button key={x} type="button" aria-pressed={side === x} onClick={() => setSide(side === x ? "" : x)} className={chip(side === x)}>
                    {x}
                  </button>
                ))}
              </div>
            ) : (
              <input className="field mt-1" value={side} maxLength={CONTEXT_LIMITS.side} placeholder="Жишээ: худалдан авагч" onChange={(e) => setSide(e.target.value)} />
            )}
          </div>
          <label className="block">
            <span className="text-[15px] font-semibold">Гэрээний дүн</span>
            <input className="field mt-1" inputMode="numeric" value={amount} maxLength={20} placeholder="Жишээ: 1 200 000" onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-[15px] font-semibold">Юунд санаа зовж байна вэ?</span>
            <textarea
              className="field mt-1 min-h-[110px] py-3"
              value={worry}
              maxLength={CONTEXT_LIMITS.worry}
              placeholder="Жишээ: хугацаанаас өмнө гарвал барьцаагаа буцааж авч чадах уу"
              onChange={(e) => setWorry(e.target.value)}
            />
          </label>
        </fieldset>
      )}

      <section aria-labelledby="pages-h">
        <h2 id="pages-h" className="text-lg font-bold text-ink">
          {asking ? "3" : "2"}. Гэрээний хуудсууд
        </h2>
        <div className="mt-3">
          <PagePicker items={items} onChange={setItems} disabled={busy} />
        </div>
      </section>

      <fieldset className="space-y-3">
        <legend className="text-lg font-bold text-ink">{asking ? "4" : "3"}. Зөвшөөрөл</legend>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={infoOk} onChange={(e) => setInfoOk(e.target.checked)} />
          <span>Энэ бол хуулийн зөвлөгөө биш, мэдээлэл гэдгийг ойлгосон.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={termsOk} onChange={(e) => setTermsOk(e.target.checked)} />
          <span>
            {/* Шинэ цонх: энэ цонхонд нээвэл сонголт, хариулт, оруулсан зургууд арилна */}
            <Link href="/terms#geree" className="link" target="_blank" rel="noopener noreferrer">
              Үйлчилгээний нөхцөл
            </Link>
            ,{" "}
            <Link href="/privacy#geree" className="link" target="_blank" rel="noopener noreferrer">
              Нууцлалын бодлого
            </Link>
            -ыг зөвшөөрч байна.
          </span>
        </label>
      </fieldset>

      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-sm text-ink" role="alert">
          {error}
        </p>
      )}

      <div>
        <button type="button" className="btn-primary w-full sm:w-auto" disabled={!ready} onClick={submit}>
          {busy ? "Илгээж байна…" : inPass ? "Үргэлжлүүлэх" : `${priceText(price)} төлөх`}
        </button>
        {missing.length > 0 && (
          <p className="mt-3 text-[15px] text-ink" role="status">
            {inPass ? "Үргэлжлүүлэхийн" : "Төлөхийн"} өмнө: {missing.join(", ")}.
          </p>
        )}
        <div className="mt-3">
          <PayNote before />
        </div>
        <p className="mt-2 text-[13px] text-muted">
          Үнэ: {tiers.base} {priceText(pricing.baseMnt)}, {tiers.large} {priceText(pricing.largeMnt)}. QPay эсвэл банкны аппаар төлнө. Төлбөрийн дараа
          шалгалт автоматаар эхэлнэ (ихэвчлэн хэдэн минут).
        </p>
      </div>
    </div>
  );
}
