"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import type { ActionSvc } from "./orders";
import { newLink } from "./order-actions";

const REFUSED = "Шинэ линк гарсангүй. Зөвхөн төлсөн, буцаагаагүй, бичиг нь устаагүй захиалгад гарна. Хуудсаа шинэчлээд дахин үзээрэй.";
const LOST = "Уучлаарай, хариу ирсэнгүй. Интернэтээ шалгаад дахин оролдоорой.";

/** Линкээ алдсан хүнд шинэ линк. Гарсан линк зөвхөн энэ дэлгэцэнд, хуудсаа хаатал байна — хаана ч хадгалахгүй */
export function NewLink({ svc, id }: { svc: ActionSvc; id: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, start] = useTransition();

  function issue() {
    setNote(null);
    start(async () => {
      const form = new FormData();
      form.set("svc", svc);
      form.set("id", id);
      try {
        const url = await newLink(form);
        if (url) setLink(url);
        else setNote(REFUSED);
      } catch (e) {
        unstable_rethrow(e); // нэвтрэлт дууссан бол /admin руу
        setNote(LOST);
      }
    });
  }

  if (link) {
    return (
      <div className="w-full min-w-[240px] max-w-[320px] space-y-2 whitespace-normal rounded-lg border border-ink bg-bg p-3 text-sm" role="status">
        <p className="font-semibold text-ink">Шинэ линк бэлэн</p>
        <p className="select-all break-all rounded-md border border-line bg-surface px-3 py-2 text-[13px] text-ink">{link}</p>
        <p>Энэ линк ганцхан удаа харагдана. Хуудсаа хаахаасаа өмнө хуулаад хүнд нь өөрөө явуулаарай. Хуучин линк хаагдсан.</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton
            text={link}
            label="Линк хуулах"
            className="!min-h-[44px]"
            onResult={(ok) => setNote(ok ? null : "Хуулагдсангүй. Дээрх линкийг удаан дараад хуулж аваарай.")}
          />
          <button type="button" className="link min-h-[44px] px-2 text-[13px]" onClick={() => setLink(null)}>
            Хуулж авсан, хаах
          </button>
        </div>
        {note && <p>{note}</p>}
      </div>
    );
  }
  return (
    <div className="max-w-[280px] whitespace-normal">
      <details>
        <summary className="btn-ghost inline-flex min-h-[44px] cursor-pointer list-none whitespace-nowrap text-sm">Шинэ линк</summary>
        <div className="mt-2 space-y-2 rounded-lg border border-line bg-bg p-3 text-sm">
          <p>Шинэ линк гармагц хуучин линк тэр дороо хаагдана. Бичиг нь хэвээр үлдэнэ. Шинэ линк гаргах уу?</p>
          <button type="button" className="btn-dark min-h-[44px] text-sm" onClick={issue} disabled={busy}>
            {busy ? "Гаргаж байна…" : "Тийм, гаргах"}
          </button>
          {note && <p role="alert">{note}</p>}
        </div>
      </details>
      <p className="mt-1 text-[12px] leading-snug text-muted">Төлсөн хүн мөн эсэхийг баримтаар нь шалгаарай</p>
    </div>
  );
}
