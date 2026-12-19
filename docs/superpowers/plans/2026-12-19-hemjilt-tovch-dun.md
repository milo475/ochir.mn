# Хэмжилт ба төлөхөөс өмнөх товч дүн — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Админд өдөр бүрийн «нээсэн → эхэлсэн → төлбөрийн алхам → төлсөн → бичиг гарсан» тоо (cookie/IP-гүй), Гомдол бичих / «Гэрээ хийсэн»-ийн «Хянах» алхамд кодоор тооцсон үнэгүй товч дүн.

**Architecture:** `DailyStat(day, key, count)` Postgres хүснэгт; хөтөч зөвхөн `view:*` ба `*:start`-ыг `/api/hit` руу илгээнэ, `created/paid/done`-ыг гэрээ шалгагч, гомдлын үйлчилгээ өөрсдөө (`d.stats`) тоолно; тоолуурын алдаа хэзээ ч урсгалыг зогсоохгүй (`bumpSafe`). Товч дүн нь `claimValueMnt`, `courtFeeMnt`, `courtsFor`-ийг дахин ашигласан цэвэр функц + client карт.

**Tech Stack:** Next.js 14 (app router), TypeScript, Prisma/Postgres, zod, vitest (node env), Tailwind.

**Spec:** docs/superpowers/specs/2026-12-19-hemjilt-tovch-dun-design.md

## Global Constraints
- Өдөр = `Asia/Ulaanbaatar` `YYYY-MM-DD`.
- Хадгалахыг хориглоно: cookie, IP, төхөөрөмжийн ID, хурууны хээ. IP-г зөвхөн санах ойн rate limit-д (минутад 60) түр.
- Зөвшөөрөгдсөн хуудас: `/`, `/services/huvi-hund`, `/services/geree`, `/geree`, `/services/gomdol`, `/gomdol`, `/margaan`. Үйлчилгээ: `geree`, `margaan`, `gomdol`. Алхам: `start`, `created`, `paid`, `done`.
- Хөтчөөс ирэх түлхүүр зөвхөн `view:<хуудас>` ба `<үйлчилгээ>:start`; `/api/hit` үргэлж 204.
- Админы туршилт (`test: true`) тоологдохгүй. Тоолуурын алдаа гомдол/шалгалт үүсгэх, төлбөр, бичихийг зогсоохгүй.
- Товч дүнд AI ашиглахгүй; хураамж «тооцоо — шүүх эцэслэн тогтооно»; ажил олгогчтой (`employment`) бол хураамж, шүүхгүй, комисс/гурван талт хороо.
- Commit зөвхөн нэрлэсэн замаар (`git commit -- <paths>`); `docs/superpowers/specs/geree-eval.md`-ийг хэзээ ч commit хийхгүй.
- Локал build: `export PATH=/tmp/node24bin:$PATH; NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/font-mock.cjs PRISMA_QUERY_ENGINE_LIBRARY=/tmp/fake-engines/libquery_engine.so.node PRISMA_SCHEMA_ENGINE_BINARY=/tmp/fake-engines/schema-engine PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 npx next build`.

## Review Focus
1. Тоолуурын DB алдаа (`bump` throw) үед гомдол үүсгэх, төлбөр баталгаажуулах, DONE болох нь хэвийн үргэлжлэх ёстой → Task 3-ын тест.
2. Хөтчөөс хуурамч түлхүүр (`gomdol:paid`, `view:/admin`) ирвэл тоологдохгүй → Task 2-ын тест.
3. Улаанбаатарын шөнө дундаас хойш (UTC 16:00–23:59) болсон үйлдэл дараагийн өдөрт → Task 1-ийн тест.
4. Үнэгүй засвар (DONE → засвар → DONE) «бичиг гарсан»-ыг 2 дахин тоолохгүй → Task 3-ын тест.
5. Ажил олгогчтой, комисс «Мэдэхгүй» хариулттай хэрэгт товч дүн ерөнхий текст гаргаж, хураамж харуулахгүй → Task 6-ын тест.

---

### Task 1: Тоолуурын цөм (түлхүүр, өдөр, санах ой ба Prisma хадгалалт)

**Files:**
- Create: `lib/stats/stats.ts`, `lib/stats/prisma.ts`, `lib/stats/deps.ts`, `prisma/migrations/20261219120000_daily_stat/migration.sql`
- Modify: `prisma/schema.prisma`
- Test: `tests/stats/stats.test.ts`

**Interfaces:**
- Produces (`lib/stats/stats.ts`):
  - `STAT_PAGES`, `STAT_SERVICES`, `STAT_STEPS` (readonly tuples, Global Constraints-ийн утгууд); `type StatPage`, `StatService`, `StatStep`; `type StatKey = \`view:${StatPage}\` | \`${StatService}:${StatStep}\``
  - `isClientKey(k: unknown): k is StatKey` — зөвхөн `view:<хуудас>` эсвэл `<үйлчилгээ>:start`
  - `statDay(at: Date): string`
  - `type StatRow = { day: string; key: StatKey; count: number }`
  - `interface StatsStore { bump(key: StatKey, day: string): Promise<void>; range(fromDay: string, toDay: string): Promise<StatRow[]> }`
  - `memoryStats(): StatsStore`
  - `bumpSafe(stats: StatsStore | undefined, key: StatKey, at: Date): Promise<void>` — хэзээ ч throw хийхгүй
- Produces (`lib/stats/prisma.ts`): `prismaStats(getPrisma: () => Promise<PrismaClient>): StatsStore` — `dailyStat.upsert` (`count: { increment: 1 }`), `findMany({ where: { day: { gte, lte } } })`
- Produces (`lib/stats/deps.ts`): `getStats(): StatsStore` — globalThis singleton; `gereeConfig().store === "memory"` бол `memoryStats()`, эс бөгөөс prisma

- [ ] **Step 1: Write the failing tests** (`tests/stats/stats.test.ts`)
  - `statDay`: `statDay(new Date("2026-12-19T15:59:00Z"))` → `"2026-12-19"`; `statDay(new Date("2026-12-19T16:30:00Z"))` → `"2026-12-20"`.
  - `isClientKey`: true — `"view:/gomdol"`, `"view:/"`, `"margaan:start"`; false — `"gomdol:paid"`, `"geree:created"`, `"view:/admin"`, `"view:/gomdol?x=1"`, `42`, `null`.
  - `memoryStats`: 3 удаа `bump("view:/gomdol","2026-12-19")`, 1 удаа `bump("view:/gomdol","2026-12-20")` → `range("2026-12-19","2026-12-19")` = `[{ day:"2026-12-19", key:"view:/gomdol", count:3 }]`; `range("2026-12-18","2026-12-20")` 2 мөр.
  - `bumpSafe`: `bump` нь throw хийдэг store-д resolve болно; `undefined` store-д resolve болно; хэвийн store-д `statDay(at)`-ын өдөрт 1 нэмнэ.
- [ ] **Step 2: Run** `npx vitest run tests/stats/stats.test.ts` — Expected: FAIL (`lib/stats/stats` олдохгүй).
- [ ] **Step 3: Implement** `lib/stats/stats.ts` (дээрх Interfaces).
- [ ] **Step 4: Run** same — Expected: PASS.
- [ ] **Step 5: Prisma.** `schema.prisma`-д `model DailyStat { day String; key String; count Int @default(0); @@id([day, key]) }` (тайлбар: «өдрийн нийлбэр — хэн болохыг хадгалахгүй»); migration SQL: `CREATE TABLE "DailyStat" ("day" TEXT NOT NULL, "key" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "DailyStat_pkey" PRIMARY KEY ("day","key"));`. `lib/stats/prisma.ts`, `lib/stats/deps.ts`.
- [ ] **Step 6: Verify** `npx prisma generate` (fake engines env) && `npx tsc --noEmit` — Expected: exit 0. (Prisma хадгалалтыг DB-гүйгээр unit тест хийх боломжгүй — tsc, build, deploy-ийн дараах production шалгалтаар баталгаажуулна.)
- [ ] **Step 7: Commit** `git commit -m "Тоолуур: DailyStat (өдөр, түлхүүр, тоо), UB өдөр, санах ой/Prisma хадгалалт" -- lib/stats prisma/schema.prisma prisma/migrations/20261219120000_daily_stat tests/stats/stats.test.ts`

### Task 2: `/api/hit`

**Files:**
- Create: `lib/stats/hit.ts`, `app/api/hit/route.ts`
- Test: `tests/stats/hit.test.ts`

**Interfaces:**
- Consumes: `isClientKey`, `statDay`, `StatsStore`, `bumpSafe`, `getStats` (Task 1)
- Produces (`lib/stats/hit.ts`):
  - `isBot(ua: string | null): boolean` — хоосон эсвэл `/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|wget|python|axios|node-fetch|go-http/i`
  - `interface Limiter { allow(ip: string, nowMs: number): boolean }`; `createLimiter(max: number, windowMs: number): Limiter` (10 000-аас их IP болбол Map-ийг цэвэрлэнэ)
  - `handleHit(i: { body: string; ua: string | null; ip: string | null; now: Date }, deps: { stats: StatsStore; limiter: Limiter }): Promise<boolean>` — тоолсон бол true. Body 200 тэмдэгтээс урт, JSON биш, `k` зөвшөөрөгдөөгүй, bot, limit хэтэрсэн → false.
- Route: `POST` → `req.text()`, `user-agent`, `x-forwarded-for`-ийн эхний IP; module-level `createLimiter(60, 60_000)`; үргэлж `new Response(null, { status: 204 })`; `runtime = "nodejs"`, `dynamic = "force-dynamic"`.

- [ ] **Step 1: Write the failing tests** (`tests/stats/hit.test.ts`, `memoryStats` + `createLimiter(60, 60_000)`, UA `"Mozilla/5.0 (iPhone)"`):
  - `{"k":"view:/gomdol"}` → true, тухайн өдөр count 1.
  - `{"k":"gomdol:paid"}`, `{"k":"view:/admin"}`, `"not json"`, 201 тэмдэгттэй body → false, store хоосон.
  - UA `"Googlebot/2.1"` эсвэл `null` → false.
  - Нэг IP-ээс 61 дэх → false; өөр IP → true; 60 сек өнгөрсний дараа ижил IP → true.
  - `ip: null` → тоолно (limit-гүй хэсэгт `"?"` гэж нэг сагсанд).
- [ ] **Step 2: Run** `npx vitest run tests/stats/hit.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `lib/stats/hit.ts`, `app/api/hit/route.ts`.
- [ ] **Step 4: Run** same — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Тоолуур: /api/hit — зөвхөн хуудас нээсэн, эхэлсэн; bot, минутад 60-аас их бол тоолохгүй; IP хадгалахгүй" -- lib/stats/hit.ts app/api/hit tests/stats/hit.test.ts`

### Task 3: Үйлчилгээ өөрөө тоолох (created, paid, done)

**Files:**
- Modify: `lib/geree/service.ts`, `lib/geree/deps.ts`, `lib/gomdol/service.ts`, `lib/gomdol/deps.ts`
- Test: `tests/geree/service.test.ts`, `tests/gomdol/v2/margaan-service.test.ts`

**Interfaces:**
- Consumes: `StatsStore`, `bumpSafe`, `getStats` (Task 1)
- Produces: `GereeDeps.stats?: StatsStore`, `GomdolDeps.stats?: StatsStore`
- Дүрэм: `createCheck` (test биш) → `geree:created`; geree `markPaid` (test биш) → `geree:paid`; geree DONE → `geree:done`. `createComplaint` (test биш) → `<svc>:created`, `markPaid` → `<svc>:paid`, runJob DONE → `<svc>:done` зөвхөн `!c.revisionUsed` үед; `<svc>` = `door === "signed" ? "margaan" : "gomdol"`. Бүгд `await bumpSafe(d.stats, key, d.now())`.

- [ ] **Step 1: Write the failing tests**
  - margaan-service: `stats: memoryStats()`-тэй setup; test биш гомдол үүсгэж fake wire-аар төлж DONE болгоход `range` → `margaan:created` 1, `margaan:paid` 1, `margaan:done` 1; дараа нь `revise` хийж DONE болоход `margaan:done` 1 хэвээр; хаалга 3 (`door: "none"`) гомдол `gomdol:created` болно; `test: true` гомдол юу ч тоолохгүй.
  - margaan-service: `bump` нь throw хийдэг stats-тай үед гомдол үүсэж, төлөгдөж, DONE болно.
  - geree service: ижил загвараар `geree:created/paid/done` 1, `test: true` → 0.
- [ ] **Step 2: Run** `npx vitest run tests/geree/service.test.ts tests/gomdol/v2/margaan-service.test.ts` — Expected: FAIL (тоо 0 / `stats` deps-д байхгүй).
- [ ] **Step 3: Implement** — deps интерфейс, 6 газарт `bumpSafe`, `getGereeDeps`/`getGomdolDeps`-д `stats: getStats()`.
- [ ] **Step 4: Run** same — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Тоолуур: гэрээ шалгалт, гомдол үүссэн/төлсөн/бичиг гарсныг үйлчилгээ өөрөө тоолно (туршилт, засвар тоолохгүй)" -- lib/geree/service.ts lib/geree/deps.ts lib/gomdol/service.ts lib/gomdol/deps.ts tests/geree/service.test.ts tests/gomdol/v2/margaan-service.test.ts`

### Task 4: Хөтчөөс илгээх (нээсэн, эхэлсэн) ба нууцлалын бодлого

**Files:**
- Create: `components/stats/Hit.tsx`
- Modify: `app/page.tsx`, `app/services/huvi-hund/page.tsx`, `app/services/geree/page.tsx`, `app/geree/page.tsx`, `app/services/gomdol/page.tsx`, `app/gomdol/page.tsx`, `app/margaan/page.tsx`, `components/gomdol/v2/Wizard.tsx`, `components/geree/UploadForm.tsx`, `app/privacy/page.tsx`

**Interfaces:**
- Consumes: `StatKey`, `isClientKey` (Task 1); `/api/hit` (Task 2)
- Produces: `"use client"` `sendHit(k: StatKey): void` (`navigator.sendBeacon("/api/hit", JSON.stringify({ k }))`, байхгүй бол `fetch(..., { method: "POST", body, keepalive: true })`, алдааг залгина); `<Hit k={...} />` — mount бүрт нэг удаа `sendHit`, юу ч render хийхгүй.
- Wizard: `mode === "create"` үед эхний алхмаас (`type`) амжилттай `next()` хийхэд нэг удаа (`useRef`) `sendHit(door === "signed" ? "margaan:start" : "gomdol:start")`. UploadForm: гэрээний төрөл анх сонгоход нэг удаа `sendHit("geree:start")`.
- Нууцлал «Техникийн мэдээлэл» li-д нэмэх өгүүлбэр (яг): «Хуудас нээсэн, үйлчилгээ эхлүүлсэн, төлсөн, бичиг гарсан тоог өдрөөр нь нийлбэрээр л хадгална — хэн болохыг (IP хаяг, cookie, төхөөрөмж) хадгалахгүй.»

- [ ] **Step 1: Implement** Hit, хуудас бүрт `<Hit k="view:<зам>" />`, Wizard, UploadForm, нууцлал. (Client компонент — vitest node орчинд DOM байхгүй тул unit тестгүй; Ruling. Баталгаа = Step 2–3.)
- [ ] **Step 2: Verify** `npx tsc --noEmit && npx next lint` — Expected: 0 алдаа.
- [ ] **Step 3: Verify locally** build → `GOMDOL_ENABLED=1 GEREE_DEV_FAKES=1 GEREE_STORE=memory GEREE_AI=fake GEREE_WIRE=fake GEREE_DEV_SEED_LAWS=1 npx next start -p 3100`; Playwright-аар `/gomdol` нээж төрөл сонгоод «Цааш» → `/api/hit` руу `view:/gomdol`, `gomdol:start` 2 хүсэлт (network) явсан, хариу 204.
- [ ] **Step 4: Commit** `git commit -m "Тоолуур: хуудас нээсэн, эхэлсэн (sendBeacon); нууцлалын бодлогод өдрийн нийлбэр" -- components/stats app/page.tsx app/services/huvi-hund/page.tsx app/services/geree/page.tsx app/geree/page.tsx app/services/gomdol/page.tsx app/gomdol/page.tsx app/margaan/page.tsx components/gomdol/v2/Wizard.tsx components/geree/UploadForm.tsx app/privacy/page.tsx`

### Task 5: Админ «Тоо»

**Files:**
- Create: `lib/stats/report.ts`, `app/admin/stats/page.tsx`
- Modify: `app/admin/page.tsx` (толгойд «Тоо» холбоос)
- Test: `tests/stats/report.test.ts`

**Interfaces:**
- Consumes: `StatRow`, `statDay`, `getStats`, `STAT_PAGES`, `StatService` (Task 1)
- Produces (`lib/stats/report.ts`):
  - `lastDays(today: string, n: number): string[]` — шинэ нь эхэндээ
  - `type FunnelRow = { day: string; opened: number; started: number; created: number; paid: number; done: number }`
  - `funnel(rows: StatRow[], days: string[], svc: StatService): { rows: FunnelRow[]; total: Omit<FunnelRow, "day"> }` — `opened` = `view:/<svc>` (geree → `/geree`)
  - `pages(rows: StatRow[], days: string[]): { page: StatPage; total: number; today: number }[]` — `STAT_PAGES` дарааллаар, `today` = `days[0]`
- Page: `if (!isAdmin()) redirect("/admin")`; 14 хоног; 3 хүснэгт (Гэрээ шалгах, Гэрээ хийсэн, Гомдол бичих — багана: Өдөр · Нээсэн · Эхэлсэн · Төлбөрийн алхам · Төлсөн · Бичиг гарсан, доор нь нийт) + хуудсуудын хүснэгт; доор «Өдөр бүрийн нийлбэр — хэн болохыг хадгалдаггүй, туршилт ороогүй».

- [ ] **Step 1: Write the failing tests** — `lastDays("2026-12-01", 3)` → `["2026-12-01","2026-11-30","2026-11-29"]`; `funnel` (`view:/gomdol` 37, `gomdol:start` 9, `gomdol:created` 3, `gomdol:paid` 1, `gomdol:done` 1 нэг өдөр; өөр үйлчилгээний мөр, 14 хоногоос гадуурх мөр нөлөөлөхгүй) → тухайн өдрийн мөр, total; өгөгдөлгүй өдөр 0-ээр; `pages` → 7 мөр, `total`, `today`.
- [ ] **Step 2: Run** `npx vitest run tests/stats/report.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** report.ts, хуудас, холбоос.
- [ ] **Step 4: Run** same — Expected: PASS; `npx tsc --noEmit` 0.
- [ ] **Step 5: Commit** `git commit -m "Админ «Тоо»: 14 хоногийн нээсэн → эхэлсэн → төлбөрийн алхам → төлсөн → бичиг гарсан, үйлчилгээ тус бүрээр" -- lib/stats/report.ts app/admin/stats app/admin/page.tsx tests/stats/report.test.ts`

### Task 6: Төлөхөөс өмнөх үнэгүй товч дүн

**Files:**
- Create: `lib/gomdol/v2/presummary.ts`, `components/gomdol/v2/PreSummaryCard.tsx`
- Modify: `components/gomdol/v2/Wizard.tsx` (Review-ийн дор, зөвшөөрөл/төлөх товчны дээр; зөвхөн `mode === "create"`), `components/gomdol/ComplaintPage.tsx` (`WAIT_MINUTES` ашиглах), `lib/gomdol/v2/courts.ts` + `lib/gomdol/v2/docs.ts` (хялбар ажиллагааны өгүүлбэрийг `SIMPLIFIED_NOTE` болгон хуваалцах)
- Test: `tests/gomdol/v2/presummary.test.ts`

**Interfaces:**
- Consumes: `claimValueMnt`, `MONEY_DEMANDS` (input.ts), `courtFeeMnt`, `FEE_SOURCE` (fee.ts), `courtsFor`, `District` (courts.ts), `evidenceFor` (questions.ts)
- Produces (`lib/gomdol/v2/presummary.ts`):
  - `WAIT_MINUTES: Record<Door, string>` = `{ none: "2–4", signed: "2–5" }`
  - `type PreSummary = { valueMnt: number | null; nonMoney: boolean; feeMnt: number | null; labor: boolean; laborWhere: string | null; courts: { civil: string; simplified: string | null } | null; district: District; evidence: string[]; docs: string[]; minutes: string }`
  - `preSummary(input: ComplaintInputV2): PreSummary` — нотлох баримт = `input.evidence ∩ evidenceFor(type, door)` + `evidenceOther`-ийг таслал/цэгтэй таслалаар хуваасан; `docs` = `["Тайлан","Шаардлага", labor ? "Өргөдөл" : "Нэхэмжлэл"]`; labor-ийн `laborWhere`: комисс «Байгаа» → «Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс», «Байхгүй» → «<дүүрэг> дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо» (other → «Сум, дүүргийн …»), бусад → «Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо».
- Card: гарчиг «Таны хэргийн товч дүн (үнэгүй)»; мөрүүд: нэхэмжлэлийн үнэ (эсвэл «Мөнгөн бус шаардлага — үнийг шүүх тогтооно»), «Улсын тэмдэгтийн хураамж (тооцоо): N₮ — {FEE_SOURCE.law}-ийн {FEE_SOURCE.paragraph}-ээр, шүүх эцэслэн тогтооно» (labor/null үед мөргүй), хаана хандах (шүүх + `SIMPLIFIED_NOTE` / аймаг, сум бол «Шүүх байгуулах тухай хуулийн хавсралтаас (legalinfo.mn) харна» / labor бол «Эхлээд {laborWhere}»), танд байгаа баримт (эсвэл «Жагсаагаагүй»), «Төлсний дараа: {docs} — ихэвчлэн {minutes} минут», доор «Таны хариултаар урьдчилан тооцсон; эцсийн бичгийг AI бичнэ». Wizard: `complaintInputV2Z.safeParse(toRaw(s, door))` амжилтгүй бол карт харагдахгүй.

- [ ] **Step 1: Write the failing tests** (`complaintInputV2Z.parse` fixture-ээр):
  - Түрээс, `refund` 1 200 000, Баянгол → `valueMnt` 1 200 000, `feeMnt` 33 350, `courts.civil` «Баянгол, Хан-Уул, Сонгинохайрхан …», `simplified` null биш, `docs` `["Тайлан","Шаардлага","Нэхэмжлэл"]`, `minutes` "2–4"; `door: "signed"` → "2–5".
  - Ажил олгогч, комисс «Байхгүй», Сүхбаатар → `labor` true, `feeMnt` null, `courts` null, `laborWhere` «Сүхбаатар дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо», `docs[2]` «Өргөдөл»; комисс «Мэдэхгүй» → ерөнхий текст.
  - Зөвхөн мөнгөн бус шаардлага, `district: "other"` → `valueMnt` null, `nonMoney` true, `feeMnt` null, `courts` null.
  - Нотлох баримт: төрөлд байхгүй зүйл хасагдана; `evidenceOther` «чат, зураг» → 2 зүйл нэмэгдэнэ.
- [ ] **Step 2: Run** `npx vitest run tests/gomdol/v2/presummary.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** presummary.ts, `SIMPLIFIED_NOTE` (docs.ts-ийн «Бага дүнтэй мөнгөн нэхэмжлэлийг хялбар ажиллагааны шүүх хянаж болно.»-г courts.ts руу), карт, Wizard, ComplaintPage.
- [ ] **Step 4: Run** `npx vitest run` (бүтэн) — Expected: бүгд PASS; `npx tsc --noEmit`, `npx next lint` 0.
- [ ] **Step 5: Commit** `git commit -m "Төлөхөөс өмнөх үнэгүй товч дүн: нэхэмжлэлийн үнэ, хураамжийн тооцоо, хаана хандах, баримт, бичгүүд (кодоор)" -- lib/gomdol/v2/presummary.ts lib/gomdol/v2/courts.ts lib/gomdol/v2/docs.ts components/gomdol/v2/PreSummaryCard.tsx components/gomdol/v2/Wizard.tsx components/gomdol/ComplaintPage.tsx tests/gomdol/v2/presummary.test.ts`

## Эцсийн шалгалт
- `npx vitest run` бүгд PASS, `npx tsc --noEmit` 0, `npx next lint` цэвэр, build exit 0.
- Локал (Task 4-ийн env): утасны 390px дээр `/gomdol`, `/margaan`-ын «Хянах» алхмын товч дүн, `/admin/stats` (админ cookie-гүй бол /admin руу) — зураг авна.
- Хэрэглэгчид зураг → зөвшөөрөл → main руу push (migration контейнер эхлэхэд ажиллана) → production-д `/api/hit` 204, `/admin/stats` (хэрэглэгч нэвтэрсэн табаас) шалгана.
