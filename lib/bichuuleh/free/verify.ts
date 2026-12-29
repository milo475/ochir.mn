import { containsAtWordBoundary, normalizeForMatch, verifyLawRefs, withSubParagraphs } from "@/lib/geree/verify";
import { titleOfLaw } from "@/lib/geree/laws/sources";
import { changingSoon } from "@/lib/laws/choose";
import type { LawArticleData, LawRef, VerifiedLawRef } from "@/lib/geree/types";
import { LAW_TALK, clip, clipSentences, hasArticleNumber, lawNumbers } from "@/lib/gomdol/verify";
import { freeKind } from "@/lib/bichuuleh/free/kinds";
import { saidIn, type RawFree } from "@/lib/bichuuleh/free/prompts";
import type { Review } from "@/lib/bichuuleh/prompts";
import { LINE } from "@/lib/bichuuleh/text";
import type { AiCaution, DraftInput, DraftResult, FreeDoc, FreeItem } from "@/lib/bichuuleh/types";
import { amountsIn, inflectedIn, reasonOf, saidNumbers } from "@/lib/bichuuleh/verify";

/**
 * Дурын бичгийн шалгалт (код). Догол мөр бүр хүний өөрийн үгийн яг иш, эсвэл хуулийн сангийн тексттэй таарсан ишлэлтэй байна.
 * Тоо бүр хүний бичсэн эсвэл тэр ишилсэн заалтад байна. Таараагүйг нь хасаж, AI-аар засуулна (`problems`); эцэст нь ч таараагүй бол
 * бичигт оруулахгүй, хүнд ил хэлнэ.
 */

const MAX = { sections: 14, items: 60, text: 1800, laws: 2, signers: 3, attachments: 10, unused: 30, questions: 5, cautions: 6, explanation: 5 } as const;
const PLACEHOLDER = /\[|\]|…|_{2,}/u;
const NAME_LINE = new RegExp(`(?<!_)${LINE}(?!_)`, "gu");
const NOT_ADDED = "Бид үүнийг найдвартай найруулж чадаагүй тул бичигт оруулаагүй. Өөрөө нэмж бичих, эсвэл хуульчаас асуугаарай.";
/** Хоногийн алданги: Иргэний хуулийн 232.6 — 0,5 хувиас ихгүй */
const DAILY = /(?:хоног|өдөр)[^.;]{0,80}?(\d+(?:[.,]\d+)?)\s*(?:хувь|хувийн|%)/giu;
const MAX_DAILY = 0.5;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const plain = (s: string) => s.replace(NAME_LINE, "");
const within = (text: string, allowed: Set<string>) => [...amountsIn(plain(text))].every((n) => allowed.has(n));
/** Ишилсэн хэсгийн бүх тоо, үсгээр бичсэн нь ч («гурван жил») */
const refNumbers = (ref: VerifiedLawRef): Set<string> => new Set([...lawNumbers(ref), ...ref.paragraphs.flatMap((p) => [...amountsIn(p.text), ...inflectedIn(p.text)])]);
const mongolian = (s: string) => /[а-яөү]/iu.test(s);

const overPenalty = (t: string) => /алданги/iu.test(t) && [...t.matchAll(DAILY)].some((m) => Number(m[1]!.replace(",", ".")) > MAX_DAILY);

export interface FreeChecked {
  result: DraftResult;
  /** AI-д буцааж хэлэх алдаа (англиар); хоосон бол бүгд таарсан */
  problems: string[];
}

export function verifyFree(raw: RawFree, input: DraftInput, list: LawArticleData[]): FreeChecked {
  const kind = freeKind(input.answers.doc);
  const articles = new Map(list.map((a) => [a.id, a]));
  const said = saidNumbers(input);
  const situation = normalizeForMatch(saidIn(input));
  const quoted = (q: string) => clean(q).length >= 3 && containsAtWordBoundary(situation, normalizeForMatch(clean(q)));
  const problems: string[] = [];
  const dropped = { clauses: 0, cautions: 0, explanation: 0, reviewed: 0, lawRefs: 0 };
  const lawOf = (refs: LawRef[]): FreeItem["law"] =>
    refs.slice(0, MAX.laws).flatMap((r) => {
      const [v] = verifyLawRefs([r], articles, dropped);
      return v ? [{ quote: clean(r.quote ?? ""), paragraph: /^тайлбар/i.test(r.paragraph ?? "") ? "" : clean(r.paragraph ?? "").replace(/\.$/, ""), ref: withSubParagraphs(v, articles) }] : [];
    });

  const unused: DraftResult["unused"] = [];
  const leave = (quote: string, reason: string) => {
    const q = clean(quote);
    if (quoted(q) && !unused.some((u) => normalizeForMatch(u.quote) === normalizeForMatch(q))) unused.push({ quote: clip(q, 400), reason });
  };

  /** Хасагдсан догол мөрийн үндэслэл: бичигт, эсвэл AI-ийн тайлбарт байгаа бол давтаж «ороогүй» гэж хэлэхгүй */
  const lost: string[] = [];

  const sections: FreeDoc["sections"] = [];
  let n = 0;
  for (const s of raw.sections.slice(0, MAX.sections)) {
    const items: FreeItem[] = [];
    for (const p of s.paragraphs) {
      const text = clean(p.text).replace(/^\d+(?:\.\d+)*[.)]\s*/, "");
      const law = lawOf(p.lawRefs);
      const basis = quoted(p.basis) ? clean(p.basis) : "";
      const allowed = new Set([...said, ...law.flatMap((l) => [...refNumbers(l.ref)])]);
      const wrong =
        text.length < 10 || text.length > MAX.text || !mongolian(text)
          ? "the text is empty, too long or not Mongolian"
          : !basis && !law.length
            ? "neither the basis nor a lawRef could be found word for word in <matter> or the provided articles"
            : PLACEHOLDER.test(plain(text))
              ? `only ${LINE} may be used as a blank`
              : hasArticleNumber(text)
                ? "it contains an article number"
                : LAW_TALK.test(text) && !law.length
                  ? "it speaks about the law without a valid lawRef"
                  : !within(text, allowed)
                    ? "it contains a number that is neither in <matter> nor in the cited paragraph"
                    : overPenalty(text)
                      ? "the daily late penalty is above the legal limit of 0.5 percent"
                      : n >= MAX.items
                        ? "the document has too many paragraphs"
                        : null;
      if (wrong) {
        dropped.clauses += 1;
        problems.push(`Paragraph «${clip(text, 160)}»: ${wrong}.`);
        lost.push(p.basis);
      } else items.push({ id: `P${(n += 1)}`, text, basis, law });
    }
    const heading = clean(s.heading).replace(/^[\dIVX]+[.)]\s*/, "");
    if (items.length) sections.push({ heading: hasArticleNumber(heading) || !within(heading, said) ? "" : clip(heading, 120), items });
  }

  /** Гарчиг, үүргийн нэр, хүлээн авагч */
  const short = (name: string, v: string, max: number, fallback: string): string => {
    const t = clean(v);
    if (!t) return fallback;
    if (t.length <= max && !PLACEHOLDER.test(t) && !hasArticleNumber(t) && within(t, said)) return t;
    problems.push(`${name} «${clip(t, 120)}» is too long or contains a number or placeholder that is not allowed.`);
    return fallback;
  };
  const doc: FreeDoc = {
    form: kind.form,
    title: short("title", raw.title, 120, kind.title).toUpperCase(),
    subject: kind.form === "letter" ? short("subject", raw.subject, 200, "") : "",
    addressee: kind.form === "letter" ? short("addressee", raw.addressee, 200, "") : "",
    roles: { a: short("roles.a", raw.roles.a, 60, "Гаргагч"), b: short("roles.b", raw.roles.b, 60, kind.form === "contract" ? "Нөгөө тал" : "") },
    signers: kind.form === "contract" ? raw.signers.map((s) => short("signers", s, 60, "")).filter(Boolean).slice(0, MAX.signers) : [],
    sections,
    attachments: kind.form === "letter" ? raw.attachments.map((x) => clip(clean(x), 200)).filter((x) => x && !PLACEHOLDER.test(x) && !hasArticleNumber(x) && within(x, said)).slice(0, MAX.attachments) : [],
  };
  if (!sections.length) problems.push("The document has no valid paragraph.");

  const allLaw = new Set([...said, ...sections.flatMap((s) => s.items.flatMap((x) => x.law.flatMap((l) => [...refNumbers(l.ref)])))]);
  const tell = (t: string) => t.length >= 5 && mongolian(t) && !hasArticleNumber(t) && !PLACEHOLDER.test(t);
  for (const u of raw.unused) {
    const reason = reasonOf(u.reason, allLaw);
    if (!reason && quoted(u.quote)) problems.push(`The reason in "unused" for «${clip(clean(u.quote), 160)}» is missing or has an article number, a placeholder or a number that is not in <matter>. Say in plain words, without them, why it is left out and what the person can do.`);
    leave(u.quote, reason ?? NOT_ADDED);
  }
  const covered = [...sections.flatMap((x) => x.items.map((p) => p.basis)), ...unused.map((u) => u.quote)].map(normalizeForMatch).filter(Boolean);
  for (const quote of lost) {
    const q = normalizeForMatch(clean(quote));
    if (q && !covered.some((c) => c.includes(q) || q.includes(c))) leave(quote, NOT_ADDED);
  }
  const cautions: AiCaution[] = [];
  for (const c of raw.cautions) {
    const text = clean(c.text);
    const law = lawOf(c.lawRefs.slice(0, 1))[0]?.ref ?? null;
    if (!tell(text) || (LAW_TALK.test(text) && !law) || !within(text, new Set([...said, ...(law ? refNumbers(law) : [])]))) dropped.cautions += 1;
    else if (cautions.length < MAX.cautions) cautions.push({ text: clipSentences(text, 700), law });
  }
  // Удахгүй солигдох хууль: ишилсэн заалт өөрчлөгдөж болохыг код өөрөө хэлнэ
  const used = new Set(sections.flatMap((s) => s.items.flatMap((x) => x.law.map((l) => l.ref.articleId))));
  const changing = new Map(list.filter((a) => used.has(a.id) && a.lawNextAt).map((a) => [a.lawTitle ?? a.lawCode, a.lawNextAt!]));
  for (const [title, day] of changing) cautions.unshift({ text: `${title} шинэ найруулгаараа ${day}-ээс мөрдөгдөнө. Энэ бичиг одоо мөрдөгдөж байгаа хуулиар бичигдсэн. Тэр өдрөөс хойш ашиглах бол дахин шалгуулаарай.`, law: null });

  const soon = list.filter((a) => used.has(a.id)).flatMap((a) => (a.pending ?? []).map((p) => ({ title: a.lawTitle ?? titleOfLaw(a), num: p.num })));
  const cited = new Set(sections.flatMap((s) => s.items.flatMap((x) => x.law.flatMap((l) => l.ref.paragraphs.map((p) => `${l.ref.articleId}|${p.num || "тайлбар"}`)))));
  const later = list.flatMap((a) => (a.changing ?? []).filter((c) => cited.has(`${a.id}|${c.num}`)).map((c) => ({ title: a.lawTitle ?? titleOfLaw(a), ...c })));
  if (later.length) cautions.unshift({ text: `${changingSoon(later)} өөрчлөгдөнө. Энэ бичиг өнөөдөр мөрдөгдөж байгаа үгээр нь бичигдсэн.`, law: null });
  if (soon.length) cautions.unshift({ text: `${changingSoon(soon)} удахгүй шинэ найруулгаар мөрдөгдөнө. Одоо мөрдөгдөж байгаа үг, дүнг нь legalinfo.mn-ээс давхар шалгаарай.`, law: null });

  const explanation = raw.explanation.map(clean).filter((e) => tell(e) && !LAW_TALK.test(e) && within(e, allLaw));
  dropped.explanation = raw.explanation.length - explanation.length;
  return {
    problems,
    result: {
      version: 1,
      clauses: [],
      unused: unused.slice(0, MAX.unused),
      questions: raw.questions.map(clean).filter((q) => tell(q) && within(q, allLaw)).slice(0, MAX.questions).map((q) => clip(q, 300)),
      cautions,
      explanation: explanation.slice(0, MAX.explanation).map((e) => clipSentences(e, 600)),
      dropped: { clauses: dropped.clauses, cautions: dropped.cautions, explanation: dropped.explanation, reviewed: 0 },
      doc,
      stale: false,
    },
  };
}

/** Хоёр дахь AI-ийн шийдвэр: шууд «үлдээ» гэснээс бусдыг хасна */
export function applyFreeReview(r: DraftResult, { decisions, missing }: Review, input: DraftInput): FreeChecked {
  const kept = new Set(decisions.filter((d) => d.keep).map((d) => d.id));
  for (const d of decisions) if (!d.keep) kept.delete(d.id);
  const why = (id: string) => decisions.find((d) => d.id === id && !d.keep);
  const kind = freeKind(input.answers.doc);
  const said = saidNumbers(input);
  const situation = normalizeForMatch(saidIn(input));
  const told = (raw = "") => reasonOf(raw, said) ?? NOT_ADDED;
  const problems: string[] = [];
  const doc = r.doc!;
  const unused = r.unused.map((u, i) => (kept.has(`U${i + 1}`) ? u : { ...u, reason: told(why(`U${i + 1}`)?.note) }));
  let reviewed = 0;
  const sections = doc.sections
    .map((s) => ({
      ...s,
      items: s.items.filter((x) => {
        if (kept.has(x.id)) return true;
        reviewed += 1;
        problems.push(`Paragraph «${clip(x.text, 160)}»: ${why(x.id)?.reason || "the reviewer did not confirm it"}`);
        if (x.basis && !unused.some((u) => normalizeForMatch(u.quote) === normalizeForMatch(x.basis))) unused.push({ quote: clip(x.basis, 400), reason: told(why(x.id)?.note) });
        return false;
      }),
    }))
    .filter((s) => s.items.length);
  const cautions = r.cautions.filter((c, i) => kept.has(`W${i + 1}`));
  const head = kept.has("T");
  if (!head) {
    problems.push(`Title, subject, addressee or roles: ${why("T")?.reason || "the reviewer did not confirm them"}`);
    cautions.unshift({ text: "Бичгийн нэр, хэнд хаягласныг баталгаажуулж чадсангүй. Өгөхөөсөө өмнө хүлээн авах газраас нь лавлаж, гараар бөглөөрэй.", law: null });
  }
  for (const m of missing) {
    const quote = clean(m.quote);
    problems.push(`Missing: ${quote ? `«${clip(quote, 160)}» ` : ""}${clip(clean(m.note), 300)}`);
    if (quote && situation.includes(normalizeForMatch(quote))) unused.push({ quote: clip(quote, 400), reason: told(m.note) });
    else if (told(m.note) !== NOT_ADDED && !LAW_TALK.test(m.note)) cautions.push({ text: told(m.note), law: null });
  }
  if (!sections.length) problems.push("The document has no valid paragraph.");
  return {
    problems,
    result: {
      ...r,
      doc: { ...doc, ...(head ? {} : { title: kind.title, subject: "", addressee: "" }), sections, attachments: doc.attachments.filter((_, i) => kept.has(`A${i + 1}`)) },
      unused: unused.slice(0, MAX.unused),
      cautions,
      questions: r.questions.filter((_, i) => kept.has(`Q${i + 1}`)),
      explanation: r.explanation.filter((_, i) => kept.has(`E${i + 1}`)),
      dropped: { ...r.dropped, reviewed },
    },
  };
}
