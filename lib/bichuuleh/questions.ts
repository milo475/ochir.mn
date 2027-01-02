import { NONE, joinPicked, picked } from "@/lib/bichuuleh/multi";
import { group, percent } from "@/lib/bichuuleh/text";
import { stopsOf, type Answers, type DraftQuestion, type OwnStep } from "@/lib/bichuuleh/types";
import { parseMoney } from "@/lib/gomdol/v2/money";
import { PRIVATE } from "@/lib/pick";

/** Асуулт, хариултын дүрэм: маягт, сервер, гэрээ бичүүлэх, гомдлын багц бүгд ижил */

/** Хүн одоо мэдэхгүй бол: бичигт гараар бөглөх зураас үлдэнэ */
export const BLANK = "Хоосон үлдээх";
const MAX_MONEY = 100_000_000_000;

/** Энэ хариултуудад харагдах асуултууд, дарааллаараа */
export const visibleIn = (all: readonly DraftQuestion[], a: Answers): DraftQuestion[] => {
  const shown = new Set<string>();
  const get = (id: string) => (shown.has(id) && a[id] !== BLANK ? (a[id] ?? "") : "");
  // Далд асуултын хуучин хариу дараагийн асуултыг гаргахгүй
  return all
    .filter((q) => {
      const ok = (q.showIf ?? []).every((s) => shown.has(s.id) && (s.is.includes(a[s.id] ?? "") || picked(a[s.id]).some((o) => s.is.includes(o)))) && !q.skip?.(get);
      if (ok) shown.add(q.id);
      return ok;
    })
    .map((q) => (q.ask ? { ...q, help: undefined, ...q.ask(get) } : q));
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(v: string): boolean {
  if (!DATE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  const y = Number(v.slice(0, 4));
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && y >= 2000 && y <= 2100;
}

/** Хариуг хэвшүүлнэ; буруу бол null */
export function normalizeDraftAnswer(q: DraftQuestion, raw: string): string | null {
  const v = raw.trim();
  if (v === BLANK) return q.blankAllowed ? BLANK : null;
  switch (q.kind) {
    case "choice":
    case "yesno":
      return (q.options ?? []).includes(v) ? v : null;
    case "multi": {
      const [all, chosen] = [q.options ?? [], picked(v)];
      if (v === NONE) return all.includes(NONE) ? NONE : null;
      return chosen.length && chosen.every((o) => all.includes(o)) ? joinPicked(all, chosen) : null;
    }
    case "date":
      return validDate(v) ? v : null;
    case "money": {
      const n = parseMoney(v);
      return n !== null && n >= 1000 && n <= MAX_MONEY ? String(n) : null;
    }
    case "count": {
      const n = /^\d{1,4}$/.test(v) ? Number(v) : NaN;
      return n >= (q.min ?? 1) && n <= (q.max ?? 9999) ? String(n) : null;
    }
    case "percent": {
      const t = v.replace(/%|хувь/giu, "").trim().replace(",", ".");
      const n = /^\d{1,3}(\.\d{1,3})?$/.test(t) ? Number(t) : NaN;
      return n >= (q.min ?? 0) && n <= (q.max ?? 100) ? String(n) : null;
    }
  }
}

/** Хариултыг хүнд харуулах хэлбэр: хураангуй, тайланд. Хоосон, буруу бол «—» */
export function displayAnswer(q: DraftQuestion, raw: string | undefined): string {
  const v = raw ? normalizeDraftAnswer(q, raw) : null;
  if (v === null) return "—";
  if (v === BLANK) return "Хоосон, гараар бөглөнө";
  if (q.kind === "multi") return picked(v).join("\n") || NONE;
  if (q.kind === "money") return `${group(Number(v))}₮`;
  if (q.kind === "percent") return `${percent(v)} хувь`;
  if (q.kind === "count") return `${v} ${q.unit ?? "сар"}`.trim();
  return q.kind === "date" ? v.replace(/-/g, ".") : v;
}

const FORMAT_ERROR: Record<DraftQuestion["kind"], (q: DraftQuestion) => string> = {
  choice: () => "Хариултаа нэг сонгоорой.",
  yesno: () => "Хариултаа нэг сонгоорой.",
  multi: (q) => (q.options?.includes(NONE) ? `Хэрэгтэйгээ тэмдэглээрэй. Аль нь ч хэрэггүй бол «${NONE}» гэж дараарай.` : "Дор хаяж нэгийг нь тэмдэглээрэй."),
  date: () => "Огноогоо шалгаарай.",
  money: () => "Дүнгээ төгрөгөөр, тоогоор бичээрэй (ж: 5 000 000).",
  count: (q) => `${q.min}–${q.max} хооронд бүхэл тоо бичээрэй.`,
  percent: (q) => `${String(q.min).replace(".", ",")}–${String(q.max).replace(".", ",")} хооронд хувиар бичээрэй.`,
};

/** Нэг асуултын алдаа; зөв бол null */
export function answerError(q: DraftQuestion, raw: string | undefined): string | null {
  if (!raw?.trim()) return q.kind === "multi" ? FORMAT_ERROR.multi(q) : q.blankAllowed ? `Хариултаа бичээрэй. Одоо мэдэхгүй бол «${BLANK}» гэж дараарай.` : "Энэ асуултад хариулаад үргэлжлүүлээрэй.";
  const v = normalizeDraftAnswer(q, raw);
  if (v === null) return FORMAT_ERROR[q.kind](q);
  return stopsOf(q).find((s) => s.is === v)?.message ?? null;
}

/** «Хоосон үлдээх» гэснийг хасна: шалгалт, угсралт хоосныг мэдэхгүйтэй адил үзнэ */
export const withoutBlank = (a: Answers): Answers => Object.fromEntries(Object.entries(a).filter(([, x]) => x !== BLANK));
/** Харагдах асуулт бүрийн хариуг шалгаж хэвшүүлнэ; далд асуултын хуучин хариу хасагдана */
export function cleanAnswers(all: readonly DraftQuestion[], raw: Answers): { answers: Answers } | { id: string; label: string; message: string } {
  const answers: Answers = {};
  for (const q of visibleIn(all, raw)) {
    const message = answerError(q, raw[q.id]);
    if (message) return { id: q.id, label: q.label, message };
    answers[q.id] = normalizeDraftAnswer(q, raw[q.id]!)!;
  }
  return { answers };
}

const PRIVATE_HERE = "Энд регистр, утас, данс, и-мэйлгүйгээр бичээрэй. Нэр, хаяг, утас, дансаа бэлэн болсны дараа өөрийн төхөөрөмж дээр бөглөнө.";
/** «Өөрийн үгээр» алхмын алдаа; зөв бол null */
export function ownWordsError(s: string, { min, max }: Pick<OwnStep, "min" | "max">): string | null {
  if (s.length > max) return `Тайлбараа ${max} тэмдэгтэд багтаагаарай.`;
  if (s.trim().length < min) return s.trim() ? `Арай дэлгэрэнгүй бичээрэй: дор хаяж ${min} тэмдэгт. Бичигт зөвхөн таны хэлснийг оруулна.` : "Энэ хэсгийг бөглөөрэй. Бичигт зөвхөн таны хэлснийг оруулна.";
  return PRIVATE.some((r) => r.test(s)) ? PRIVATE_HERE : null;
}
