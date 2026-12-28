"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { DocItem } from "@/lib/account/service";
import { dateMn } from "@/lib/geree/date";
import { send } from "./api";
import { allSaved, forget, SERVICE, unlist, type SavedDoc } from "./saved";

const STATUS: Record<string, string> = {
  AWAITING_PAYMENT: "Төлбөр хүлээж байна",
  PAID: "Бэлдэж байна",
  READING: "Бэлдэж байна",
  ANALYZING: "Бэлдэж байна",
  WRITING: "Бэлдэж байна",
  NEEDS_REUPLOAD: "Таны хариу хэрэгтэй",
  NEEDS_REVISION: "Таны хариу хэрэгтэй",
  DONE: "Бэлэн",
  FAILED: "Саад гарсан",
};
const SMALL = "link min-h-[44px] px-1 text-[15px]";

/** Нэвтэрсэн хүний бичгүүд: нээх, устгах, энэ төхөөрөмж дээрхийг нэмэх, гарах, бүртгэлээ устгах */
export function AccountDocs({ email, docs }: { email: string; docs: DocItem[] }) {
  const router = useRouter();
  const [device, setDevice] = useState<SavedDoc[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  // Бүртгэлд аль хэдийн орсныг хоёр жагсаалтад зэрэг харуулахгүй
  const loose = () => allSaved().filter((s) => !docs.some((d) => d.id === s.id));
  useEffect(() => setDevice(loose()), [docs]); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(run: () => Promise<string | null>) {
    setBusy(true);
    setNote(null);
    try {
      const text = await run();
      setAsking(null);
      if (text) setNote({ bad: false, text });
      router.refresh();
    } catch (e) {
      setNote({ bad: true, text: e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу." });
    } finally {
      setBusy(false);
    }
  }
  const claim = () =>
    act(async () => {
      const list = loose();
      const { ids } = await send<{ ids: string[] }>("/api/burtgel/bichig", "POST", { items: list.map(({ kind, token }) => ({ kind, token })) });
      for (const s of list) if (ids.includes(s.id)) unlist(s.kind, s.id);
      setDevice(loose());
      const left = list.length - ids.length;
      return left ? `${ids.length} бичиг нэмэгдлээ. Үлдсэн ${left} нь хугацаа нь дууссан эсвэл өөр бүртгэлд байгаа тул нэмэгдсэнгүй.` : "Бичгүүд тань бүртгэлд нэмэгдлээ.";
    });
  const remove = (d: DocItem) =>
    act(async () => {
      await send("/api/burtgel/bichig", "DELETE", { kind: d.kind, id: d.id });
      forget(d.kind, d.id);
      return "Бичиг устлаа.";
    });
  const logout = () => act(async () => (await send("/api/nevtreh/garah", "POST", {}), null));
  const close = () =>
    act(async () => {
      await send("/api/burtgel", "DELETE", {});
      for (const d of docs) forget(d.kind, d.id);
      return "Бүртгэл тань бичиг, ярианыхаа хамт устлаа.";
    });

  return (
    <div className="space-y-6">
      {note && (
        <p role={note.bad ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-[15px] text-ink ${note.bad ? "border-tertiary/40 bg-tertiary/10" : "border-line bg-surface"}`}>
          {note.text}
        </p>
      )}
      {device.length > 0 && (
        <section className="rounded-xl bg-accent-soft p-4 sm:p-5">
          <p className="text-[16px] font-bold text-ink">Энэ төхөөрөмж дээр бүртгэлд ороогүй {device.length} бичиг байна</p>
          <ul className="mt-2 space-y-1 text-[15px]">
            {device.map((d) => (
              <li key={d.href}>
                <a href={d.href} className="link">
                  {d.type}
                </a>{" "}
                <span className="text-muted">
                  {d.service} · {dateMn(d.createdAt)}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn-primary mt-4 w-full sm:w-auto" onClick={() => void claim()} disabled={busy}>
            Бүртгэлдээ нэмэх
          </button>
        </section>
      )}
      <section aria-labelledby="docs-h">
        <h2 id="docs-h" className="text-xl font-bold">
          Бүртгэл дэх бичгүүд
        </h2>
        {docs.length ? (
          <ul className="card mt-3 divide-y divide-line">
            {docs.map((d) => (
              <li key={d.id} className="px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <span className="min-w-0">
                    <span className="block text-[16px] font-semibold text-ink">{d.type}</span>
                    <span className="block text-[14px] text-muted">
                      {SERVICE[d.kind]} · {dateMn(d.createdAt)} · {STATUS[d.status] ?? d.status}
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-3">
                    <a href={`/api/burtgel/neeh/${d.kind}/${d.id}`} className={`${SMALL} inline-flex items-center`} aria-label={`${d.type}, ${dateMn(d.createdAt)}: нээх`}>
                      Нээх
                    </a>
                    <button type="button" className={SMALL} onClick={() => setAsking(d.id)} disabled={busy} aria-label={`${d.type}, ${dateMn(d.createdAt)}: устгах`}>
                      Устгах
                    </button>
                  </span>
                </div>
                {asking === d.id && (
                  <p className="flex flex-wrap items-center gap-x-4 text-[15px] text-ink">
                    Устгасны дараа сэргээх боломжгүй.
                    <button type="button" className={SMALL} onClick={() => void remove(d)} disabled={busy}>
                      Тийм, устгах
                    </button>
                    <button type="button" className={SMALL} onClick={() => setAsking(null)} disabled={busy}>
                      Болих
                    </button>
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[15px] leading-relaxed text-text">Одоогоор хоосон байна. Нэвтэрсэн үедээ захиалсан бичиг тань энд өөрөө орно.</p>
        )}
      </section>
      <section aria-labelledby="acc-h" className="border-t border-line pt-5 text-[15px]">
        <h2 id="acc-h" className="font-bold text-ink">
          Бүртгэл
        </h2>
        <p className="mt-1 break-all text-text">{email}</p>
        <div className="mt-1 flex flex-wrap gap-x-6">
          <button type="button" className={SMALL} onClick={() => void logout()} disabled={busy}>
            Гарах
          </button>
          <button type="button" className={SMALL} onClick={() => setAsking("account")} disabled={busy}>
            Бүртгэлээ устгах
          </button>
        </div>
        {asking === "account" && (
          <div className="mt-3 rounded-lg border border-tertiary/40 bg-tertiary/10 p-4 text-ink">
            <p>Бүртгэл, доторх бүх бичиг, AI-тай ярьсан яриа тань бүгд устна. Бэлдэж байгаа захиалга зогсож, AI чатын авсан эрх ч дуусна. Сэргээх боломжгүй.</p>
            <div className="mt-2 flex flex-wrap gap-x-6">
              <button type="button" className={SMALL} onClick={() => void close()} disabled={busy}>
                Тийм, бүгдийг устгах
              </button>
              <button type="button" className={SMALL} onClick={() => setAsking(null)} disabled={busy}>
                Болих
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
