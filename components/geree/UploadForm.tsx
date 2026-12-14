"use client";

import Link from "next/link";
import { useState } from "react";
import { priceForPages, tierLabels, type Pricing } from "@/lib/geree/price";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, type ContractType } from "@/lib/geree/types";
import { PagePicker, appendPages, pageTotal, type PageItem } from "./PagePicker";
import { saveCheck } from "./storage";

const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

/** /geree — төрөл сонгох → хуудас оруулах → зөвшөөрөл → төлөх */
export function UploadForm({ pricing }: { pricing: Pricing }) {
  const [type, setType] = useState<ContractType | null>(null);
  const [items, setItems] = useState<PageItem[]>([]);
  const [infoOk, setInfoOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = !!type && items.length > 0 && infoOk && termsOk && !busy;
  // 1–10 хуудас 15 000₮, 11–20 хуудас 20 000₮ — PDF, зургийг хуудасны тоогоор адил
  const price = priceForPages(pageTotal(items), pricing);
  const tiers = tierLabels(pricing);

  async function submit() {
    if (!ready || !type) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("type", type);
      form.append("consent", "1");
      appendPages(form, items);
      const r = await fetch("/api/geree", { method: "POST", body: form });
      const body = (await r.json().catch(() => ({}))) as { id?: string; token?: string; error?: string; priceMnt?: number };
      if (!r.ok || !body.id || !body.token) throw new Error(body.error ?? "Илгээж чадсангүй. Дахин оролдоно уу.");
      saveCheck({ id: body.id, token: body.token, type, createdAt: new Date().toISOString() });
      // Үнийг сервер тогтооно. Товчин дээрхээс өөр бол төлбөр рүү шууд оруулахгүй — шалгалтын хуудас бодит үнийг харуулна.
      if (body.priceMnt !== price) return location.assign(`/geree/${body.token}`);
      const p = await fetch(`/api/geree/${body.token}/pay`, { method: "POST" });
      const pay = (await p.json().catch(() => ({}))) as { url?: string };
      // Төлбөрийн хуудас үүсэхгүй бол шалгалтын хуудсанд «Төлөх» товч бий
      location.assign(p.ok && pay.url ? pay.url : `/geree/${body.token}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-lg font-bold text-ink">1. Ямар гэрээ вэ?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CONTRACT_TYPES.map((t) => {
            const on = type === t;
            return (
              <label
                key={t}
                className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-4 text-[15px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${
                  on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"
                }`}
              >
                <input type="radio" name="type" value={t} className="sr-only" checked={on} onChange={() => setType(t)} />
                {CONTRACT_TYPE_LABEL[t]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="pages-h">
        <h2 id="pages-h" className="text-lg font-bold text-ink">
          2. Гэрээний хуудсууд
        </h2>
        <div className="mt-3">
          <PagePicker items={items} onChange={setItems} disabled={busy} />
        </div>
      </section>

      <fieldset className="space-y-3">
        <legend className="text-lg font-bold text-ink">3. Зөвшөөрөл</legend>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={infoOk} onChange={(e) => setInfoOk(e.target.checked)} />
          <span>Энэ бол хуулийн зөвлөгөө биш, мэдээлэл гэдгийг ойлгосон.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={termsOk} onChange={(e) => setTermsOk(e.target.checked)} />
          <span>
            <Link href="/terms#geree" className="link">
              Үйлчилгээний нөхцөл
            </Link>
            ,{" "}
            <Link href="/privacy#geree" className="link">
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
          {busy ? "Илгээж байна…" : `${priceText(price)} төлөх`}
        </button>
        <p className="mt-2 text-[13px] text-muted">
          Үнэ: {tiers.base} {priceText(pricing.baseMnt)}, {tiers.large} {priceText(pricing.largeMnt)}. QPay эсвэл банкны аппаар төлнө. Төлбөрийн дараа
          шалгалт автоматаар эхэлнэ (ихэвчлэн хэдэн минут).
        </p>
      </div>
    </div>
  );
}
