import { parseDecision, parseList } from "@/lib/cases/parse";
import type { CasesStore, CrawlState } from "@/lib/cases/store";

/**
 * shuukh.mn-ээс шийдвэр цуглуулах. Нэг дуудалт = нэг хүсэлт; серверийн хуваарь 10 секунд тутам дуудна (instrumentation).
 * Эхлээд доорх тоо хүртэл шинээс нь хуучин руу дүүргэнэ (~14 700 шийдвэр, 2 хоног орчим), дараа нь өдөрт нэг удаа шинээр
 * гарсныг нэмнэ. Сайт татгалзвал завсарлага аажмаар уртасна. Санал өгөх, нэвтрэх зүйл байхгүй, нийтэд нээлттэй хуудас.
 */

/**
 * Маргааны төрөл (shuukh.mn-ийн дугаар) → хэдийг хадгалах. Нэг шийдвэр хэд хэдэн төрөлтэй байдаг тул нийлбэр нь
 * ~14 700-аас арай их. Иргэдэд хамаатай, манай үйлчилгээний төрлүүд
 */
export const COLLECT: { type: number; name: string; want: number }[] = [
  { type: 5, name: "Эд хөрөнгө хөлслөх", want: 330 },
  { type: 7, name: "Түрээс", want: 1650 },
  { type: 53, name: "Ажлаас үндэслэлгүй халагдсан", want: 1250 },
  { type: 54, name: "Цалин хөлс", want: 800 },
  { type: 13, name: "Хөдөлмөрийн гэрээ", want: 800 },
  { type: 57, name: "Хөдөлмөрийн бусад", want: 1250 },
  { type: 19, name: "Даатгал", want: 440 },
  { type: 14, name: "Аялал", want: 40 },
  { type: 15, name: "Тээвэр", want: 140 },
  { type: 11, name: "Ажил гүйцэтгэх", want: 2500 },
  { type: 12, name: "Хөлсөөр ажиллах", want: 500 },
  { type: 1, name: "Худалдах, худалдан авах", want: 3300 },
  { type: 4, name: "Зээл", want: 2700 },
];

export const COLLECT_EVERY = { firstMs: 60_000, everyMs: 10_000 };
const DAY = 86_400_000;
const FROM = "2020/01/01";
const PAUSE_MIN_MS = 5 * 60_000;
const PAUSE_MAX_MS = 12 * 60 * 60_000;
/** Дараалсан хэдэн алдааны дараа эзэнд нэг удаа хэлэх */
const TELL_AFTER = 6;

export interface CollectDeps {
  store: CasesStore;
  fetchText: (url: string, ajax: boolean) => Promise<string>;
  now: () => Date;
  notify: (t: string) => Promise<void>;
}

export const listUrl = (type: number, page: number, until: Date) => {
  const day = until.toISOString().slice(0, 10).replace(/-/g, "/");
  const q = new URLSearchParams({ id: "1", court_cat: "1", bb: "1", page: String(page), court_order: "1", date_order: "1", result: "", daterange: `${FROM} - ${day}` });
  q.append("zuil[]", String(type));
  return `https://shuukh.mn/site/case_ajax?${q}`;
};
export const decisionUrl = (id: number) => `https://shuukh.mn/single_case/${id}?id=1&court_cat=1&bb=1`;

/** Сайтын буруу (бүх хүсэлт зогсох ёстой) — нэг хуудасны алдаанаас ялгана */
export class SiteRefused extends Error {}

interface Pause {
  failures: number;
  until: number;
}
const pauses = new WeakMap<CasesStore, Pause>();
const pauseOf = (s: CasesStore) => pauses.get(s) ?? { failures: 0, until: 0 };
/** Админд: одоо түр зогссон эсэх */
export const collectPause = (s: CasesStore, now: Date): Pause & { on: boolean } => ({ ...pauseOf(s), on: pauseOf(s).until > now.getTime() });

export type CollectStep = "paused" | "idle" | { list: number; added: number } | { read: number } | { failed: string };

async function nextList(d: CollectDeps): Promise<{ state: CrawlState; have: number; want: number } | null> {
  const saved = new Map((await d.store.states()).map((s) => [s.type, s]));
  const now = d.now().getTime();
  let best: { state: CrawlState; have: number; want: number } | null = null;
  for (const { type, want } of COLLECT) {
    const state = saved.get(type) ?? { type, page: 1, filled: false, freshAt: null, total: 0 };
    if (state.filled && state.freshAt && now - state.freshAt.getTime() < DAY) continue;
    const have = state.filled ? want : await d.store.countByType(type);
    // Хамгийн дутуу төрлөөс — эхний цагуудаас л бүх төрөлд жишээ гарна
    if (!best || have / want < best.have / best.want) best = { state, have, want };
  }
  return best;
}

/** Нэг алхам: уншаагүй шийдвэр байвал нэгийг унших, үгүй бол нэг хуудас жагсаалт */
export async function collectOnce(d: CollectDeps): Promise<CollectStep> {
  const pause = pauseOf(d.store);
  const now = d.now();
  if (now.getTime() < pause.until) return "paused";
  const unread = await d.store.nextUnread();
  let step: CollectStep;
  try {
    if (unread !== null) {
      let parsed;
      try {
        parsed = parseDecision(await d.fetchText(decisionUrl(unread), false));
      } catch (e) {
        // Энэ хуудасны буруу бол тоолж, дараагийнх руу; сайт өөрөө татгалзсан бол энэ шийдвэрийг буруутгахгүй
        if (!(e instanceof SiteRefused)) await d.store.markFailed(unread);
        throw e;
      }
      await d.store.saveDecision(unread, parsed, now);
      step = { read: unread };
    } else {
      const next = await nextList(d);
      if (!next) return "idle";
      const { state } = next;
      const { rows, total } = parseList(await d.fetchText(listUrl(state.type, state.page, now), true));
      // Нийт тоотой атлаа мөргүй бол хуудасны хэлбэр өөрчлөгдсөн — «дүүрсэн» гэж андуурахгүй
      if (!rows.length && total > 0 && state.page === 1) throw new SiteRefused("жагсаалт уншигдсангүй");
      const added = await d.store.addFound(rows, state.type);
      const have = await d.store.countByType(state.type);
      const last = !rows.length || (total > 0 && have >= total);
      if (state.filled) {
        // Шинийг шалгах: хуудас бүхэлдээ шинэ бол дараагийнх руу, үгүй бол маргааш
        const more = added === rows.length && !last;
        await d.store.saveState({ ...state, total, page: more ? state.page + 1 : 1, freshAt: more ? state.freshAt : now });
      } else {
        const full = last || have >= next.want;
        await d.store.saveState({ ...state, total, filled: full, page: full ? 1 : state.page + 1, freshAt: full ? now : null });
      }
      step = { list: state.type, added };
    }
    pauses.delete(d.store);
    return step;
  } catch (e) {
    const failures = pause.failures + 1;
    const why = e instanceof Error ? e.message.slice(0, 80) : "алдаа";
    // Нэг эвдэрсэн хуудас — үргэлжилнэ. Сайт татгалзсан эсвэл дараалан алдвал завсарлана
    const wait = e instanceof SiteRefused || failures >= 3 ? Math.min(PAUSE_MAX_MS, PAUSE_MIN_MS * 2 ** Math.min(10, failures - 1)) : 0;
    pauses.set(d.store, { failures, until: now.getTime() + wait });
    if (failures === TELL_AFTER) await d.notify(`⚠️ Шүүхийн шийдвэрийн сан: shuukh.mn-ээс татаж чадахгүй байна (${why}). Өмнө татсан нь хэвээр, өөрөө дахин оролдоно.`).catch(() => undefined);
    return { failed: why };
  }
}

const UA = "OchirGereeBot/1.0 (+https://ochirservice.com)";

/** shuukh.mn-ээс татах (production) */
export async function fetchShuukh(url: string, ajax: boolean): Promise<string> {
  if (new URL(url).hostname !== "shuukh.mn") throw new Error("shuukh.mn биш хаяг");
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: ajax ? "application/json, text/html" : "text/html", Cookie: "lang=mn", ...(ajax ? { "X-Requested-With": "XMLHttpRequest" } : {}) },
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
      redirect: "error",
    });
  } catch {
    throw new SiteRefused("холбогдсонгүй");
  }
  if (res.status !== 200) throw res.status === 404 || res.status >= 500 ? new Error(`HTTP ${res.status}`) : new SiteRefused(`HTTP ${res.status}`);
  return new TextDecoder("utf-8").decode(await res.arrayBuffer());
}
