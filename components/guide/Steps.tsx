import Link from "next/link";
import type { VerifiedLawRef } from "@/lib/geree/types";
import type { GuideStep } from "@/lib/guide/steps";
import { Law } from "../laws/Law";

/** Дугаарласан алхмууд, тус бүр хуулийн албан бичвэртэйгээ. Хуулийн нэг ч хэсэг нь одоо батлагдаагүй алхмыг харуулахгүй */
export function Steps({ title, steps, laws }: { title: string; steps: readonly GuideStep[]; laws: Record<string, VerifiedLawRef> }) {
  const shown = steps.filter((s) => (s.law ?? []).every((r) => laws[r]));
  if (!shown.length) return null;
  return (
    <section className="card no-print p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <ol className="mt-4 space-y-5">
        {shown.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-surface">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1.5 text-[15px] leading-relaxed">
              <h3 className="text-[16px] font-bold leading-snug text-ink">{s.title}</h3>
              {s.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
              {s.link &&
                (s.link.url.startsWith("/") ? (
                  <Link href={s.link.url} className="link inline-block">
                    {s.link.label}
                  </Link>
                ) : (
                  <a href={s.link.url} target="_blank" rel="noopener noreferrer" className="link inline-block">
                    {s.link.label}
                  </a>
                ))}
              {s.law?.map((r) => <Law key={r} law={laws[r]!} cite={r} />)}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
