import { fetchLegalinfo } from "@/lib/geree/laws/sync";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { parseLawHtml } from "@/lib/geree/laws/parse";
import type { LawArticleData, LibraryCode } from "@/lib/geree/types";
import { withDelays } from "@/lib/laws/delays";
import { CONSTITUTION_CATEGORY, LAW_CATEGORY, LIST_URL, lawUrl, readLawList } from "@/lib/laws/list";
import { effectiveFromText, inUse, isMainLaw, laterDay, niceTitle, sameLawKey, startsByAnotherLaw } from "@/lib/laws/rules";
import { charsOf, type LawRow, type LawsStore, type Listed } from "@/lib/laws/store";

/**
 * Монголын бүх хуулийг legalinfo.mn-ээс цуглуулах. Нэг дуудалт = нэг хууль; серверийн хуваарь 15 секунд тутам дуудна
 * (instrumentation), анх ~370 хууль хоёр цаг орчимд дүүрнэ. Дараа нь жагсаалт, хууль бүрийг долоо хоног тутам шинэчилнэ:
 * шинэ хууль өөрөө нэмэгдэж, хүчингүй болсон нь хасагдаж, шинэ найруулга нь мөрдөгдөх өдрөө солигдоно.
 */
export const LAWS_EVERY = { firstMs: 90_000, everyMs: 15_000 };
const DAY = 86_400_000;
const FRESH_MS = 7 * DAY;
const RETRY_MS = DAY;
const PAUSE_MIN_MS = 5 * 60_000;
const PAUSE_MAX_MS = 12 * 60 * 60_000;
const TELL_AFTER = 6;
/** Жагсаалт үүнээс богино бол хуудасны хэлбэр өөрчлөгдсөн */
const MIN_LISTED = 200;

export interface LawsDeps {
  store: LawsStore;
  fetchHtml: (url: string) => Promise<string>;
  postList: (body: string) => Promise<string>;
  now: () => Date;
  notify: (t: string) => Promise<void>;
}

/** Гэрээ шалгах зэрэг үйлчилгээний өөрийн хуулиуд (lib/geree/laws/sources.ts): тэнд шинэчлэгддэг */
export const CORE_CODE = new Map(LAW_SOURCES.map((s) => [s.lawId, s.code]));

interface Pause {
  failures: number;
  until: number;
}
const pauses = new WeakMap<LawsStore, Pause>();
export const lawsPause = (s: LawsStore, now: Date) => {
  const p = pauses.get(s) ?? { failures: 0, until: 0 };
  return { ...p, on: p.until > now.getTime() };
};

class Rejected extends Error {}

export const elsewhereKeys = (rows: { title: string; startsElsewhere: boolean }[]) => new Set(rows.filter((r) => r.startsElsewhere).map((r) => sameLawKey(r.title)));
export const usesOf = (rows: LawRow[], now: Date) => {
  const listed = rows.filter((r) => r.listed);
  return inUse(listed, now, elsewhereKeys(listed));
};

async function refreshList(d: LawsDeps, before: LawRow[]): Promise<void> {
  const [main, basic] = [await readLawList(d.postList, LAW_CATEGORY), await readLawList(d.postList, CONSTITUTION_CATEGORY)];
  if (main.laws.length < MIN_LISTED || !basic.laws.length) throw new Rejected(`жагсаалт дутуу (${main.laws.length})`);
  const elsewhere = new Set(main.laws.flatMap((l) => startsByAnotherLaw(l.title) ?? []));
  const laws: Listed[] = [...main.laws, ...basic.laws].filter((l) => isMainLaw(l.title)).map((l) => ({ ...l, startsElsewhere: elsewhere.has(sameLawKey(l.title)) }));
  if (!main.complete || !basic.complete) {
    // Дутуу уншсан бол байсан хуулийг «хасагдсан» гэж андуурахгүй
    const have = new Set(laws.map((l) => l.id));
    for (const r of before) if (r.listed && !have.has(r.id)) laws.push({ id: r.id, title: r.title, enactedAt: r.enactedAt, effectiveAt: r.effectiveAt ?? "", startsElsewhere: r.startsElsewhere });
  }
  const fresh = await d.store.saveList(laws, d.now());
  if (!before.length) return;
  const have = new Set(laws.map((l) => l.id));
  const gone = before.filter((r) => r.listed && !have.has(r.id));
  const core = new Set(before.filter((r) => CORE_CODE.has(r.id)).map((r) => sameLawKey(r.title)));
  const lines = [
    ...fresh.map((l) => `+ ${niceTitle(l.title)} (${l.enactedAt})${core.has(sameLawKey(l.title)) ? " — ⚠️ гэрээ шалгах, гомдлын хуулийн ШИНЭ НАЙРУУЛГА, код өөрчлөх хэрэгтэй" : ""}`),
    ...gone.map((l) => `− ${niceTitle(l.title)}${CORE_CODE.has(l.id) ? " — ⚠️ гэрээ шалгах, гомдолд хэрэглэдэг хууль" : ""}`),
  ];
  if (lines.length) await d.notify(`📚 Хуулийн сан: legalinfo.mn-ийн жагсаалт өөрчлөгдлөө\n${lines.slice(0, 20).join("\n")}`).catch(() => undefined);
}

/** Хуудсыг уншиж шалгана. Эргэлзээтэй бол хуучин хуулбар хэвээр үлдэнэ */
export function readLaw(html: string, row: Pick<LawRow, "id" | "chars">): LawArticleData[] {
  const law = parseLawHtml(html, `L${row.id}` as LibraryCode, lawUrl(row.id));
  if (law.status === "repealed" || law.status === "suspended") throw new Rejected("legalinfo.mn дээр хүчингүй, эсвэл үйлчлэл нь зогссон гэж байна");
  const seen = new Set<string>();
  // Сайт дээр нэг дугаар хоёр удаа гарвал (Банкны тухай 46: хуучин, шинэ нь) сүүлийнх нь шинэ найруулга
  const articles = [...law.articles].reverse().filter((a) => !seen.has(a.id) && seen.add(a.id)).reverse();
  const chars = charsOf(articles);
  if (!articles.length || chars < 80) throw new Rejected("зүйл уншигдсангүй");
  if (chars < row.chars * 0.6) throw new Rejected(`текст огцом богиноссон (${row.chars} → ${chars} тэмдэгт)`);
  return withDelays(articles);
}

export type LawsStep = "paused" | "idle" | { list: number } | { read: string } | { failed: string };

/** Нэг алхам: жагсаалт хуучирсан бол жагсаалт, үгүй бол хамгийн удаан шинэчлээгүй нэг хууль */
export async function lawsOnce(d: LawsDeps): Promise<LawsStep> {
  const now = d.now();
  const t = now.getTime();
  const pause = lawsPause(d.store, now);
  if (pause.on) return "paused";
  let row: LawRow | undefined;
  try {
    const rows = await d.store.all();
    const listedAt = Math.max(0, ...rows.map((r) => r.seenAt.getTime()));
    let step: LawsStep;
    if (t - listedAt > FRESH_MS) {
      await refreshList(d, rows);
      step = { list: (await d.store.all()).filter((r) => r.listed).length };
    } else {
      const use = usesOf(rows, now);
      // Орлогдсон хуучин хувилбар хэрэггүй; удахгүй мөрдөгдөхийг нь өдрөө хүлээж бэлэн байлгана
      const due = rows.filter((r) => {
        const u = use.get(r.id);
        if (!u || (!u.use && (u.why === "old" || u.why === "skip")) || CORE_CODE.has(r.id)) return false;
        return (!r.syncedAt || t - r.syncedAt.getTime() > FRESH_MS) && (!r.errorAt || t - r.errorAt.getTime() > RETRY_MS);
      });
      row = due.sort((a, b) => (a.syncedAt?.getTime() ?? 0) - (b.syncedAt?.getTime() ?? 0) || (a.enactedAt < b.enactedAt ? 1 : -1))[0];
      if (!row) return "idle";
      const articles = readLaw(await d.fetchHtml(lawUrl(row.id)), row);
      const own = effectiveFromText(articles.slice(-4).map((a) => a.text).join("\n"));
      await d.store.saveLaw(row.id, articles, laterDay(row.effectiveAt, own), now);
      step = { read: row.id };
      if (due.length === 1 && !row.syncedAt) await d.notify(`📚 Хуулийн сан дүүрлээ: ${[...use.values()].filter((u) => u.use).length} хууль чатад бэлэн.`).catch(() => undefined);
    }
    pauses.delete(d.store);
    return step;
  } catch (e) {
    const why = e instanceof Error ? e.message.slice(0, 120) : "алдаа";
    if (row) await d.store.saveError(row.id, why, now).catch(() => undefined);
    // Нэг хуулийн хуудас эвдэрсэн бол хуучнаараа үлдээд үргэлжилнэ, эзэнд нэг удаа хэлнэ; дараалан алдвал завсарлана
    const failures = pause.failures + 1;
    const wait = failures >= 3 ? Math.min(PAUSE_MAX_MS, PAUSE_MIN_MS * 2 ** Math.min(10, failures - 3)) : 0;
    pauses.set(d.store, { failures, until: t + wait });
    const tell = failures === TELL_AFTER ? `legalinfo.mn-ээс дараалан татаж чадсангүй (${why})` : row && e instanceof Rejected && !row.error && failures < TELL_AFTER ? `${niceTitle(row.title)} — ${why}` : null;
    if (tell) await d.notify(`⚠️ Хуулийн сан: ${tell}. Өмнөх хуулбар хэвээр, өөрөө дахин оролдоно.`).catch(() => undefined);
    return { failed: why };
  }
}

const UA = "OchirGereeBot/1.0 (+https://ochirservice.com)";

/** Жагсаалтын хуудас (production) */
export async function postLegalinfo(body: string): Promise<string> {
  const res = await fetch(LIST_URL, {
    method: "POST",
    headers: { "User-Agent": UA, "X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body,
    signal: AbortSignal.timeout(45_000),
    cache: "no-store",
    redirect: "error",
  });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return res.text();
}
export { fetchLegalinfo };
