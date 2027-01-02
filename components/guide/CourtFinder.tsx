"use client";

import { useState } from "react";
import { adminCourt, AIMAGS, civilAppealCourt, civilCourt, familyCourt, PLACES, simpleCourt, SOUM_COURTS, type AimagName } from "@/lib/courts";

/** Оршин суугаа газраас анхан шатны шүүхийн нэр. Шүүх байгуулах тухай хуулийн жагсаалтаар (lib/courts.ts), AI биш */
export function CourtFinder() {
  const [place, setPlace] = useState("");
  const aimag = AIMAGS.find((a) => place === `${a} аймаг`) as AimagName | undefined;
  const soumCourts = aimag ? (SOUM_COURTS[aimag] ?? []) : [];
  const rows = place
    ? [
        { what: "Иргэний хэрэг (өр, гэрээ, хохирол, хөдөлмөр)", court: civilCourt(place) },
        ...(simpleCourt(place) ? [{ what: "Бага дүнтэй мөнгөн нэхэмжлэл (тусгайлсан журам)", court: simpleCourt(place)! }] : []),
        { what: "Гэр бүл, хүүхдийн хэрэг", court: familyCourt(place) },
        { what: "Төрийн байгууллагын шийдвэртэй маргах (захиргааны хэрэг)", court: adminCourt(place) },
        { what: "Иргэний хэргийн давж заалдах шат", court: civilAppealCourt(place) },
      ]
    : [];
  return (
    <div className="card p-5 sm:p-6">
      <label htmlFor="court-place" className="text-[16px] font-semibold text-ink">
        Хариуцагч хаана оршин суудаг, эсвэл байрладаг вэ?
      </label>
      <select id="court-place" className="field mt-2 h-14 text-[16px]" value={place} onChange={(e) => setPlace(e.target.value)}>
        <option value="">Дүүрэг, аймгаа сонгоно уу</option>
        {PLACES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <div aria-live="polite">
        {rows.length > 0 && (
          <dl className="mt-5 space-y-3 text-[15px] leading-relaxed">
            {rows.map((r) => (
              <div key={r.what}>
                <dt className="text-muted">{r.what}</dt>
                <dd className="font-semibold text-ink">{r.court}</dd>
              </div>
            ))}
            {soumCourts.length > 0 && (
              <div>
                <dt className="text-muted">Энэ аймгийн зарим сум өөр шүүхэд харьяалагдана</dt>
                {soumCourts.map((c) => (
                  <dd key={c.name} className="mt-1">
                    <span className="font-semibold text-ink">{c.name}</span>: {c.soums.join(", ")} сум
                  </dd>
                ))}
              </div>
            )}
          </dl>
        )}
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-muted">
        Нэхэмжлэлийг ихэвчлэн хариуцагчийн оршин суугаа газрын шүүхэд гаргадаг. Үл хөдлөх хөрөнгө, гэрээнд заасан газар зэрэг зарим маргаанд өөр шүүх харьяалж болно. Шүүхийн нэрийг Шүүх байгуулах тухай хуулийн
        жагсаалтаар гаргав.
      </p>
    </div>
  );
}
