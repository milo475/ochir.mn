"use client";

import Link from "next/link";
import { useMemo } from "react";
import { doubtful, lawsOf, valueText } from "@/lib/geree/check/show";
import type { CheckReport, Duty, DutyKind, Found, Item, ReadTopic } from "@/lib/geree/check/types";
import { kindLabel } from "@/lib/geree/check/kinds";
import { dateMn } from "@/lib/geree/date";
import { chapterWord } from "@/lib/geree/mn";
import type { TranscriptPage } from "@/lib/geree/types";
import { FixBox, FixClause, FixLack, Situation, Undo, type OnFix } from "./Fix";
import { ALWAYS_NOT_CHECKED, LawBlock, Suggested, Transcript } from "./parts";

export const RULE_NOTE =
  "Тайлангийн дүгнэлт, зөвлөмж бүр урьдчилан бичиж, хуулийн албан бичвэртэй тулгасан дүрмээр гарсан. AI зөвхөн гэрээний текстийг уншиж, заалтын байрыг олсон, буруу уншсан байж болно. Энэ бол хуулийн зөвлөгөө биш. Гарын үсэг зурахаасаа өмнө гэрээгээ эхнээс нь дуустал өөрөө уншаарай.";

const DUTY: Record<DutyKind, string> = { pay: "Төлөх", do: "Хийх", not: "Хийж болохгүй" };
/** «3.2», эсвэл «2-р хуудас» */
const at = (c: { no: string; page: number }) => (c.no ? `${c.no} дугаар заалт, ${c.page}-р хуудас` : `${c.page}-р хуудас`);

function Quote({ c }: { c: { quote: string; no: string; page: number } }) {
  if (!c.quote) return <p className="doc-quote">Таны оруулсан</p>;
  return (
    <blockquote className="doc-quote">
      «{c.quote}» <span className="doc-page">({at(c)})</span>
    </blockquote>
  );
}

type Key = "sum" | "worry" | "doubt" | "limit" | "care" | "lack" | "duty" | "pair" | "before" | "not";

/**
 * Гэрээ шалгасан тайлан, баримт бичгийн хэлбэрээр (A4 хуудас). Бүх үг нь тогтсон дүрмээс (lib/geree/check), ишлэл нь гэрээнээс,
 * хууль нь legalinfo.mn-ээс. `onFix` өгвөл хүн уншилтыг засаж, тал, төрлөө солих боломжтой; хэвлэх, хуульчид харуулахад өгөхгүй.
 */
export function RuleReport({ report: r, transcript, typeLabel, date, pages, switches = 0, onFix }: { report: CheckReport; transcript: TranscriptPage[] | null; typeLabel: string; date?: string; pages?: number; switches?: number; onFix?: OnFix }) {
  const by = useMemo(() => new Map(r.reading.clauses.map((c) => [c.id, c])), [r]);
  const topics = useMemo(() => new Map(r.read.map((t) => [t.topic, t])), [r]);
  const doubts = doubtful(r);
  const limit = r.items.filter((i) => i.level === "limit");
  const care = r.items.filter((i) => i.level === "care");
  const names = r.reading.roles;
  const other = r.side === "a" ? "b" : "a";

  // Хоосон бүлэг дугаар эзлэхгүй
  const shown: Record<Key, boolean> = {
    sum: true,
    worry: !!r.worry,
    doubt: doubts.length > 0,
    limit: limit.length > 0,
    care: care.length > 0,
    lack: r.lacks.length > 0,
    duty: r.reading.duties.length > 0,
    pair: r.pairs.length > 0,
    before: r.before.length > 0,
    not: true,
  };
  const order = (Object.keys(shown) as Key[]).filter((k) => shown[k]);
  const no = (k: Key) => order.indexOf(k) + 1;

  /** Сэдэв тайлангийн хаана гарсныг: «3.1. Алданги …» */
  const places = (topic: string): { id: string; text: string }[] => [
    ...limit.flatMap((x, i) => (x.topic === topic ? [{ id: `r-limit-${i}`, text: `${no("limit")}.${i + 1}. ${x.title}` }] : [])),
    ...care.flatMap((x, i) => (x.topic === topic ? [{ id: `r-care-${i}`, text: `${no("care")}.${i + 1}. ${x.title}` }] : [])),
    ...r.lacks.flatMap((x, i) => (x.topic === topic ? [{ id: `r-lack-${i}`, text: `${no("lack")}.${i + 1}. ${x.title}` }] : [])),
    ...r.pairs.flatMap((x, i) => (x.topic === topic ? [{ id: `r-pair-${i}`, text: `${no("pair")}.${i + 1}. ${x.label}` }] : [])),
  ];

  const items = (key: "limit" | "care", list: Item[]) =>
    list.map((x, i) => (
      <div key={`${x.id}-${i}`} id={`r-${key}-${i}`} className="doc-item scroll-mt-24">
        <h4>
          {no(key)}.{i + 1}. {x.title}
        </h4>
        <p className="doc-label">Гэрээнд:</p>
        {x.clauses.map((id) => by.get(id)).map((c) => c && <Read key={c.id} c={c} t={topics.get(c.topic)} onFix={onFix} />)}
        <p className="doc-label">Яагаад анхаарах вэ:</p>
        <p>{x.explain}</p>
        {x.law.length > 0 && <p className="doc-label">Хуульд:</p>}
        {lawsOf(r.laws, x.law).map((l) => (
          <LawBlock key={l.articleId} law={l} />
        ))}
        <p className="doc-label">Юу хийх вэ:</p>
        <p>{x.advice}</p>
        {x.text && <Suggested text={x.text} label={x.adds ? "Нэмж бичүүлэх заалт:" : "Оронд нь бичүүлэх үг:"} />}
      </div>
    ));

  const head = (k: Key, title: string) => (
    <h3 id={`h-${k}`}>
      {chapterWord(no(k))}. {title}
    </h3>
  );

  return (
    <div className="space-y-6">
      {onFix && <Situation r={r} switches={switches} onFix={onFix} />}
      <div className="doc-wrap">
        <article className="doc-sheet doc-report" aria-labelledby="rep-title">
          <div className="doc-head">
            <div>
              <p className="font-bold">Vexo · Гэрээ шалгах</p>
              <p>ochirservice.com</p>
              {date && <p className="doc-date">{dateMn(date)}</p>}
            </div>
            <div className="doc-aside">
              <p>Гэрээ: {typeLabel}</p>
              <p>
                Та: {names[r.side]}
                {r.askSide && onFix ? " (дээр сонгоорой)" : ""}
              </p>
              <p>Нөгөө тал: {names[other]}</p>
              {pages ? <p>Хуудасны тоо: {pages}</p> : null}
            </div>
          </div>

          <h2 id="rep-title" className="doc-title">
            ГЭРЭЭ ШАЛГАСАН ТАЙЛАН
          </h2>

          <section className="doc-chapter" aria-labelledby="h-sum">
            {head("sum", "ТОВЧ ДҮН")}
            <p>Шалгасан дүрэм: {kindLabel(r.key)}.</p>
            {r.key === "other" && (
              <p>
                Энэ төрлийн гэрээнд зориулсан тусгай дүрэм одоогоор байхгүй тул бүх гэрээнд хамаарах ерөнхий дүрмээр шалгалаа. Зөвхөн энэ төрлийн гэрээнд хуулиар тавьдаг тусгай шаардлагыг энэ тайлан хамраагүй.
              </p>
            )}
            <ul className="doc-list doc-dash">
              <li>
                Хуультай зөрсөн заалт: <b>{limit.length}</b>
              </li>
              <li>
                Анхаарах заалт: <b>{care.length}</b>
              </li>
              <li>
                Гэрээнээс олдоогүй зүйл: <b>{r.lacks.length}</b>
              </li>
              {doubts.length > 0 && (
                <li>
                  Эргэлзээтэй уншсан, танаар батлуулах заалт: <b>{doubts.length}</b>
                </li>
              )}
            </ul>
            {r.items.length > 0 ? (
              <>
                <p>Эхлээд эдгээрийг үзээрэй:</p>
                <ul className="doc-list doc-dash">
                  {[...limit.map((x, i) => ({ x, id: `r-limit-${i}` })), ...care.map((x, i) => ({ x, id: `r-care-${i}` }))].slice(0, 5).map(({ x, id }) => (
                    <li key={id}>
                      <a href={`#${id}`}>{x.title}</a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Дүрэмд таарсан асуудал олдсонгүй. Энэ нь гэрээ бүхэлдээ асуудалгүй гэсэн үг биш: юуг шалгаагүйг төгсгөлд нь бичсэн.</p>
            )}
          </section>

          {shown.worry && (
            <section className="doc-chapter" aria-labelledby="h-worry">
              {head("worry", "ТАНЫ САНАА ЗОВСОН ЗҮЙЛ")}
              <blockquote className="doc-quote">«{r.worry}»</blockquote>
              {r.reading.worry.map((t) => {
                const list = places(t);
                const clauses = topics.get(t)?.clauses.map((id) => by.get(id)).filter((c): c is Found => !!c && !c.off) ?? [];
                if (!list.length && !clauses.length) return null;
                return (
                  <div key={t}>
                    {topics.get(t) && <p className="doc-label">{topics.get(t)!.label}:</p>}
                    {clauses.map((c) => (
                      <Quote key={c.id} c={c} />
                    ))}
                    {list.map((x) => (
                      <p key={x.id}>
                        <a href={`#${x.id}`} className="underline">
                          {x.text}
                        </a>
                      </p>
                    ))}
                  </div>
                );
              })}
              {!r.reading.worry.some((t) => places(t).length || topics.get(t)) && <p>Үүнд шууд холбогдох заалт гэрээнээс олдсонгүй. Доорх уншсан бүх заалтаа өөрөө нэг хараарай.</p>}
              <p className="no-print font-sans text-[0.9em]">
                Хуульд юу гэж заасныг{" "}
                <Link href="/chat" className="link">
                  AI чатаас үнэгүй асууж
                </Link>{" "}
                болно.
              </p>
            </section>
          )}

          {shown.doubt && (
            <section className="doc-chapter" aria-labelledby="h-doubt">
              {head("doubt", "ЭРГЭЛЗЭЭТЭЙ УНШСАН ЗААЛТ")}
              <p>
                Эдгээр заалтыг хэд дахин уншихад өөр өөр гарсан тул эргэлзээтэй хэсгийг нь дүрэмд оруулаагүй. {onFix ? "Гэрээгээ хараад зөвийг нь сонгоорой, тэр даруй шалгана." : "Гэрээгээ хараад өөрөө шалгаарай."}
              </p>
              {doubts.map((c, i) => {
                const t = topics.get(c.topic);
                const fields = t?.fields ?? [];
                return (
                  <div key={c.id} className="doc-item">
                    <h4>
                      {no("doubt")}.{i + 1}. {t?.label}
                    </h4>
                    <Quote c={c} />
                    {onFix && t ? (
                      <div className="no-print mt-3 rounded-xl border border-line bg-bg p-4 font-sans">
                        <FixClause key={stamp(c)} c={c} label={t.label} fields={fields} onFix={onFix} />
                      </div>
                    ) : (
                      <p className="doc-meta">Тодорхойгүй: {c.sure ? fields.filter((f) => c.values[f.id]?.sure === false).map((f) => f.label).join(", ") : "энэ сэдэвт хамаатай эсэх"}</p>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {shown.limit && (
            <section className="doc-chapter" aria-labelledby="h-limit">
              {head("limit", "ХУУЛЬТАЙ ЗӨРСӨН ЗААЛТ")}
              <p>Хуулийн тогтоосон хэмжээнээс гарсан, эсвэл хуулиар хориглосон заалтууд.</p>
              {items("limit", limit)}
            </section>
          )}

          {shown.care && (
            <section className="doc-chapter" aria-labelledby="h-care">
              {head("care", "АНХААРАХ ЗААЛТ")}
              <p>Хуулиар болох ч танд ашиггүй, эсвэл маргаан гаргаж болох заалтууд.</p>
              {items("care", care)}
            </section>
          )}

          {shown.lack && (
            <section className="doc-chapter" aria-labelledby="h-lack">
              {head("lack", "ГЭРЭЭНЭЭС ОЛДООГҮЙ ЗҮЙЛ")}
              <p>Эдгээр гэрээнд бичигдээгүй бололтой. Өөр үгээр бичсэн байж болох тул өөрөө нэг хараарай.</p>
              {r.lacks.map((x, i) => (
                <div key={x.topic} id={`r-lack-${i}`} className="doc-item scroll-mt-24">
                  <h4>
                    {no("lack")}.{i + 1}. {x.title}
                  </h4>
                  <p>{x.why}</p>
                  {x.pages.length > 0 && <p className="doc-meta">Холбогдох үг {x.pages.join(", ")}-р хуудсанд байна. Тэнд бичсэн эсэхийг хараарай.</p>}
                  {lawsOf(r.laws, x.law).map((l) => (
                    <LawBlock key={l.articleId} law={l} />
                  ))}
                  {x.text && <Suggested text={x.text} label="Нэмж бичүүлэх заалт:" />}
                  {onFix && (
                    <FixBox label="Энэ нь гэрээнд минь байгаа">
                      <FixLack l={x} onFix={onFix} />
                    </FixBox>
                  )}
                </div>
              ))}
            </section>
          )}

          {shown.duty && (
            <section className="doc-chapter" aria-labelledby="h-duty">
              {head("duty", "ХЭН ЮУ ХИЙХ ВЭ")}
              <Duties title={`Та (${names[r.side]})`} list={r.reading.duties.filter((d) => d.who === r.side)} />
              <Duties title={`Нөгөө тал (${names[other]})`} list={r.reading.duties.filter((d) => d.who === other)} />
            </section>
          )}

          {shown.pair && (
            <section className="doc-chapter" aria-labelledby="h-pair">
              {head("pair", "БУСАД ЗААЛТ, ХУУЛЬД ЮУ ГЭЖ ЗААСАН")}
              <p>Эдгээрт дээрх шиг асуудал таараагүй. Хуулийн үгийг хажууд нь тавив, өөрөө харьцуулаарай.</p>
              {r.pairs.map((x, i) => (
                <div key={x.topic} id={`r-pair-${i}`} className="doc-item scroll-mt-24">
                  <h4>
                    {no("pair")}.{i + 1}. {x.label}
                  </h4>
                  {x.clauses.map((id) => by.get(id)).map((c) => c && <Quote key={c.id} c={c} />)}
                  {x.note && <p>{x.note}</p>}
                  {lawsOf(r.laws, x.law).map((l) => (
                    <LawBlock key={l.articleId} law={l} />
                  ))}
                </div>
              ))}
            </section>
          )}

          {shown.before && (
            <section className="doc-chapter" aria-labelledby="h-before">
              {head("before", "ГАРЫН ҮСЭГ ЗУРАХААС ӨМНӨ")}
              <ul className="doc-list doc-dash">
                {r.before.map((b) => (
                  <li key={b.text}>
                    {b.text}
                    {lawsOf(r.laws, b.law).map((l) => (
                      <LawBlock key={l.articleId} law={l} />
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="doc-chapter" aria-labelledby="h-not">
            {head("not", "ЮУГ ШАЛГААГҮЙ")}
            <ul className="doc-list doc-dash">
              {r.blanks.length > 0 && <li>Бөглөөгүй хоосон зай {r.blanks.join(", ")}-р хуудсанд байна. Гарын үсэг зурахаасаа өмнө бүгдийг нь бөглүүлээрэй.</li>}
              {r.unread.length > 0 && <li>Зургаас уншигдаагүй үг {r.unread.map((u) => u.page).join(", ")}-р хуудсанд бий. Тэр хэсгийг өөрөө уншаарай.</li>}
              {r.off.length > 0 && <li>Хууль нь саяхан өөрчлөгдсөн тул энэ удаа шалгаагүй сэдэв: {r.off.join(", ")}.</li>}
              {r.rest.length > 0 && <li>Манай дүрэмд хамаарахгүй заалтууд: {r.rest.map((x) => x.no).join(", ")}. Эдгээрийг өөрөө уншаарай.</li>}
              {ALWAYS_NOT_CHECKED.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>

          <p className="doc-note">Анхааруулга: {RULE_NOTE}</p>
        </article>
      </div>

      <ReadList r={r} by={by} onFix={onFix} />
      <Transcript pages={transcript} />
    </div>
  );
}

/** Засвар хадгалагдмагц маягт шинэ утгаараа дахин эхэлнэ */
const stamp = (c: Found) => `${c.id}:${c.sure}:${JSON.stringify(c.values)}`;

function Read({ c, t, onFix }: { c: Found; t?: ReadTopic; onFix?: OnFix }) {
  return (
    <>
      <Quote c={c} />
      {onFix && t && (
        <FixBox label="Буруу уншсан бол засах">
          <FixClause key={stamp(c)} c={c} label={t.label} fields={t.fields} onFix={onFix} />
        </FixBox>
      )}
    </>
  );
}

function Duties({ title, list }: { title: string; list: Duty[] }) {
  if (!list.length) return null;
  return (
    <div className="doc-item">
      <h4>{title}</h4>
      {(Object.keys(DUTY) as DutyKind[]).map((k) => {
        const some = list.filter((d) => d.kind === k);
        if (!some.length) return null;
        return (
          <div key={k}>
            <p className="doc-label">{DUTY[k]}:</p>
            <ul className="doc-list doc-dash">
              {some.map((d) => (
                <li key={`${d.no}${d.quote}`}>
                  {d.quote} <span className="doc-page">({at(d)})</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** Гэрээнээс юу уншсаныг бүгдийг нь: хүн тулгаж, засна */
function ReadList({ r, by, onFix }: { r: CheckReport; by: ReadonlyMap<string, Found>; onFix?: OnFix }) {
  if (!r.read.length && !r.rest.length) return null;
  return (
    <details className="card no-print p-5 sm:p-6">
      <summary className="cursor-pointer text-lg font-bold text-ink">
        Гэрээнээс юу уншсан бэ <span className="text-[13px] font-normal text-muted">— буруу бол засаарай, тайлан шууд шинэчлэгдэнэ</span>
      </summary>
      <div className="mt-4 divide-y divide-line">
        {r.read.map((t) => (
          <section key={t.topic} className="space-y-4 py-4 first:pt-0">
            <h3 className="text-[16px] font-bold text-ink">{t.label}</h3>
            {t.clauses.map((id) => by.get(id)).map(
              (c) =>
                c && (
                  <div key={c.id} className="text-[15px] leading-relaxed">
                    <p className={c.off ? "text-muted line-through" : "text-ink"}>{c.quote ? `«${c.quote}»` : "Таны оруулсан"}</p>
                    {c.quote && <p className="text-[13px] text-muted">{at(c)}</p>}
                    {c.off ? (
                      <p className="text-[14px] text-muted">Хассан. {onFix && <Undo fix={{ act: "aside", id: c.id, on: false }} onFix={onFix} />}</p>
                    ) : (
                      <>
                        {t.fields.length > 0 && (
                          <dl className="mt-2 grid gap-x-4 gap-y-1 text-[14px] sm:grid-cols-[auto_1fr]">
                            {t.fields.map((f) => (
                              <div key={f.id} className="contents">
                                <dt className="text-muted">{f.label}</dt>
                                <dd className="text-ink">
                                  {valueText(f, c.values[f.id]?.v ?? "")}
                                  {c.values[f.id]?.sure === false && <span className="ml-2 text-muted">(эргэлзээтэй)</span>}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {onFix && (
                          <FixBox label="Засах">
                            <FixClause key={stamp(c)} c={c} label={t.label} fields={t.fields} onFix={onFix} />
                          </FixBox>
                        )}
                      </>
                    )}
                  </div>
                ),
            )}
          </section>
        ))}
        {onFix && r.kept.length > 0 && (
          <section className="space-y-1 py-4 text-[15px] leading-relaxed">
            <h3 className="text-[16px] font-bold text-ink">Та «гэрээнд минь байгаа» гэсэн</h3>
            {r.kept.map((t) => (
              <p key={t.topic}>
                {t.label} <Undo fix={{ act: "here", topic: t.topic, on: false }} onFix={onFix} />
              </p>
            ))}
          </section>
        )}
        {r.rest.length > 0 && (
          <section className="space-y-2 py-4 text-[15px] leading-relaxed">
            <h3 className="text-[16px] font-bold text-ink">Манай дүрэмд хамаарахгүй заалтууд</h3>
            {r.rest.map((x) => (
              <p key={`${x.no}${x.text}`}>{x.text}</p>
            ))}
          </section>
        )}
      </div>
    </details>
  );
}
