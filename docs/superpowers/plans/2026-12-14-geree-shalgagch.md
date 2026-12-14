# Гэрээ шалгагч (AI contract checker) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

_Монголоор товч: ochirservice.com дотор гэрээ шалгагч — хуулийн сан (legalinfo.mn), ишлэл шалгагч, Wire төлбөр, AI (унших → шинжлэх → нягтлах), тайлан, танилцуулга, админ; системд зөвхөн webhook-ийн жижиг засвар._

**Goal:** A person uploads contract photos/PDF on ochirservice.com, pays 15 000₮ via Wire, and gets a Mongolian report whose every contract quote and law citation is machine-verified.

**Architecture:** Everything lives in the Next.js 14 site (`/home/claude/ochir.mn`, branch `geree-shalgagch`). Pure logic (law parsing, segmentation, verification, state machine) sits in `lib/geree/*` behind injected ports (`GereeStore`, `GereeAi`, `WirePort`), so it is unit-tested with fakes and the whole flow runs locally with memory/fake adapters. Production adapters: Prisma (site Postgres), Anthropic SDK, Wire REST.

**Tech Stack:** Next.js 14.2 App Router, TypeScript, Tailwind, Prisma 6.19 (Postgres), zod, `@anthropic-ai/sdk`, `node-html-parser`, `pdf-lib`, vitest (new, dev only). Node 24 locally (`export PATH=/tmp/node24bin:$PATH`), pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-14-geree-shalgagch-design.md`

## Global Constraints

- Lives only in repo `milo475/ochir.mn`. The only change in `ochir-delivery` is Task 14.
- Price: `GEREE_PRICE_MNT` env, default `15000` (MNT, integer).
- Model: `GEREE_MODEL` env, default `claude-opus-5-5`.
- Files: 1–20 images (JPEG/PNG, ≤ 3 MB each after client resize) **or** one PDF (≤ 20 pages, ≤ 15 MB). Client resizes images to 1568 px long edge, JPEG q≈0.85.
- No AI call before payment. One free re-upload per paid check (unreadable / not Mongolian).
- Token: 32 random bytes base64url; DB stores only sha256 hex. The token never goes to Wire; Wire URLs use the public check id: success `${SITE_URL}/geree/r/<id>?paid=1`, cancel `${SITE_URL}/geree/r/<id>`.
- Wire metadata exactly `{ app: "ochir-site", kind: "geree", ref: <check id> }`. No webhook in the site; status via `GET /v1/payment_intents/:id`, at most once per 10 s per check.
- Retention: uploaded files deleted right after a successful transcription; unpaid checks expire after 24 h (Wire re-checked first — paid ones are kept and processed); reports + transcripts deleted 30 days after DONE; user "Одоо устгах" deletes immediately.
- Never log or send to Telegram any contract text; Telegram only gets type, page count, amount, id.
- Law text shown in reports always comes from the stored library (legalinfo.mn), never from AI output.
- Law sources: Иргэний хууль lawId `299` (code `IH`), Хөдөлмөрийн тухай хууль (2021) `16230709635751` (`HT`), Хэрэглэгчийн эрхийг хамгаалах тухай хууль `551` (`HEHT`), ЗГ-ын 406-р тогтоол (2026-10-14) `17909594590852` (`ZG406`). URL pattern `https://legalinfo.mn/mn/detail?lawId=<id>`.
- Contract types (ids → labels): `apartment` «Орон сууц захиалга», `rental` «Байр түрээс», `loan` «Зээл», `employment` «Хөдөлмөрийн гэрээ», `vehicle` «Машин худалдах», `other` «Бусад».
- Statuses: `AWAITING_PAYMENT`, `PAID`, `READING`, `NEEDS_REUPLOAD`, `ANALYZING`, `DONE`, `FAILED`, `EXPIRED`, `DELETED` (stored as TEXT).
- Routes: `/services/geree`, `/geree`, `/geree/[token]`, `/geree/[token]/print`, `/geree/r/[id]`, `/api/geree`, `/api/geree/[token]`, `/api/geree/[token]/pay`, `/api/geree/[token]/files`, `/admin/geree`. `/geree/*` noindex.
- Nav: new third group `{ id: "personal", label: "Хувь хүнд", items: [{ href: "/services/geree", label: "Гэрээ шалгах" }] }`.
- Report disclaimer (exact): «Энэ бол AI-ийн шинжилгээ, хуулийн зөвлөгөө биш. Алдаа байж болно — чухал шийдвэр гаргахдаа гэрээ, хуулийн текстээ өөрөө нягтална уу.»
- Forbidden copy anywhere: «100%», «хуульчийн түвшин», invented testimonials or user counts.
- Local fakes only with `GEREE_DEV_FAKES=1` plus `GEREE_STORE=memory`, `GEREE_AI=fake`, `GEREE_WIRE=fake`. Production never sets these.
- Secrets (`ANTHROPIC_API_KEY`, `WIRE_API_KEY`, `ADMIN_PASSWORD`) are entered by the user in Railway; never typed by Claude.
- UI copy in Mongolian; money via `tg()` from `data/prices.ts`. Commit trailers: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01LS4WaQe9Jnas62moos3bya`.

## Review Focus

1. iPhone HEIC or other undecodable images → upload must fail with a clear Mongolian message, never a half-made check (Task 10: server sniffs magic bytes; HEIC → 415 «Зөвхөн JPEG, PNG зураг эсвэл PDF»).
2. Customer pays but never returns from Wire (closed tab) → opening the link later still confirms and processes; the 24 h cleanup must not expire a paid check (Task 9 test `cleanup keeps paid-but-unconfirmed`).
3. Double-tap «Төлөх» or many concurrent polls → one payment intent per check and one running job (Task 9 tests `startPayment reuses PI`, `runJob runs once concurrently`).
4. Genuine quotes that differ only by whitespace, line breaks, «»/""/„“ quotes, soft hyphens, or Latin/Cyrillic look-alikes (о/o, е/e, с/c, а/a, р/p, х/x) must verify; fabricated or partial-word quotes must not (Task 4 tests).
5. legalinfo.mn returns a partial/changed page → the previous library stays, a Telegram warning is sent, and checks are not accepted while required articles are missing (Task 8 tests).

---

### Task 1: Tooling, shared types, config

**Files:**
- Modify: `package.json` (add deps `@anthropic-ai/sdk`, `node-html-parser`, `pdf-lib`; devDeps `vitest`; script `"test": "vitest run"`)
- Create: `vitest.config.ts` (alias `@` → repo root, alias `server-only` → `tests/empty.ts`, include `tests/**/*.test.ts`)
- Create: `tests/empty.ts`, `lib/geree/types.ts`, `lib/geree/config.ts`
- Test: `tests/geree/config.test.ts`

**Interfaces:**
- Produces (`lib/geree/types.ts`): `CONTRACT_TYPES` (tuple), `ContractType`, `CONTRACT_TYPE_LABEL: Record<ContractType,string>`, `CheckStatus`, `LawCode = "IH"|"HT"|"HEHT"|"ZG406"`, `LawParagraph {num; text; notes: string[]}`, `LawArticleData {id; lawCode; number; title; paragraphs; text; sourceUrl}`, `TranscriptPage {page; text; unreadable: number}`, `Segment {id; page; text}`, `Severity = "high"|"medium"|"low"`, `Quote {segmentId; text}`, `LawRef {articleId; paragraph?; quote?}`, `RawFinding {id; title; severity; quotes; explanation; lawRefs; recommendation; suggestedText?}`, `RawMissing {id; title; why; searchTerms; lawRefs; suggestedText?}`, `RawReport {findings; missing; questions; notChecked; isContract}`, `VerifiedLawRef {articleId; lawTitle; articleNumber; articleTitle; paragraphs; sourceUrl}`, `VerifiedFinding {id; title; severity; quotes: (Quote & {page:number})[]; explanation; basis: "law"|"advice"; law: VerifiedLawRef[]; recommendation; suggestedText?; needsReview?: boolean}`, `VerifiedMissing {id; title; why; basis; law; suggestedText?; needsReview?: boolean}` (`needsReview` is internal and stripped before saving), `VerifiedReport {version: 1; riskLevel: Severity; top: string[]; findings; missing; questions; notChecked; dropped: {findings; quotes; lawRefs; missing}}`, `Usage {inputTokens; outputTokens}`.
- Produces (`lib/geree/config.ts`): `gereeConfig(env?: Record<string,string|undefined>): GereeConfig` with `{ priceMnt: number; model: string; anthropicKey: string|null; wireKey: string|null; wireBaseUrl: string|null; allowedOperators: string[]|null; store: "prisma"|"memory"; ai: "anthropic"|"fake"; wire: "real"|"fake" }`.

- [ ] **Step 1:** `pnpm add @anthropic-ai/sdk node-html-parser pdf-lib && pnpm add -D vitest`; add `test` script and `vitest.config.ts`.
- [ ] **Step 2: Write the failing test** `tests/geree/config.test.ts`:
  - `gereeConfig({})` → `priceMnt 15000`, `model "claude-opus-5-5"`, `store "prisma"`, `ai "anthropic"`, `wire "real"`, keys `null`.
  - `gereeConfig({ GEREE_PRICE_MNT: "100" }).priceMnt === 100`; `"abc"`, `"0"`, `"-5"` → `15000`.
  - fakes ignored without `GEREE_DEV_FAKES=1`: `gereeConfig({ GEREE_STORE: "memory", GEREE_AI: "fake" })` → `prisma`/`anthropic`; with `GEREE_DEV_FAKES: "1"` → `memory`/`fake`.
  - `WIRE_ALLOWED_OPERATORS: " qpay, khanbank ,"` → `["qpay","khanbank"]`.
- [ ] **Step 3:** Run `pnpm test tests/geree/config.test.ts` → FAIL (module missing).
- [ ] **Step 4:** Implement `types.ts`, `config.ts`.
- [ ] **Step 5:** Run → PASS; `pnpm typecheck` clean.
- [ ] **Step 6:** Commit `Гэрээ шалгагч: vitest, төрлүүд, тохиргоо`.

### Task 2: legalinfo.mn law parser

**Files:**
- Create: `lib/geree/laws/parse.ts`
- Create: `tests/fixtures/legalinfo-ih-excerpt.html` — real markup copied from `https://legalinfo.mn/mn/detail?lawId=299` via Chrome (`.main-huuliin-content` outerHTML trimmed to the chapter containing articles 231–233, plus the page title element and one sidebar radio-label block to prove it is ignored).
- Test: `tests/geree/law-parse.test.ts`

**Interfaces:**
- Consumes: `LawCode`, `LawArticleData`, `LawParagraph` (Task 1).
- Produces: `parseLawHtml(html: string, code: LawCode, sourceUrl: string): { title: string; articles: LawArticleData[] }`.

Parsing rules (the markup does not determine these): read only `<p>` elements inside `.main-huuliin-content`; article header regex `^(\d+(?:\/\d+)?)\s+(?:дугаар|дүгээр)\s+зүйл\.?\s*(.*)$`; paragraph regex `^(\d+(?:\.\d+)+)\.\s*(.*)$` (keeps `232.4`, `3.1.1`); a line wrapped in `/…/` is an amendment note appended to the previous paragraph's `notes` (or to the article if none); lines «Хэвлэх», empty lines, chapter titles (all-caps lines containing «БҮЛЭГ» or «ХЭСЭГ»), are skipped; unnumbered text after a header becomes paragraph `num: ""`; `article.id = \`${code}-${number}\``; `text` = paragraphs joined `"\n"` as `"${num}.${text}"`; entities decoded, whitespace collapsed.

- [ ] **Step 1: Write the failing test**: from the fixture → `articles.find(a => a.id === "IH-232")` has `title "Анз"`, paragraph `"232.4"` whose text starts `Анз нь торгууль, алданги гэсэн төрөлтэй байна.`, paragraph `"232.3"` has a note containing `2011 оны 12 дугаар сарын 15`; no paragraph text equals `Хэвлэх`; the upper-case sidebar label is not an article; articles are in document order; `title` of the law is `ИРГЭНИЙ ХУУЛЬ`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement with `node-html-parser` (`parse(html).querySelectorAll(".main-huuliin-content p")`).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: legalinfo.mn хуулийн парсер`.

### Task 3: Law sources, per-type article selection, checklists

**Files:**
- Create: `lib/geree/laws/sources.ts`, `lib/geree/laws/selection.ts`
- Test: `tests/geree/selection.test.ts`

**Interfaces:**
- Produces: `LAW_SOURCES: { code: LawCode; title: string; lawId: string; url: string; minArticles: number }[]` (titles: «Иргэний хууль», «Хөдөлмөрийн тухай хууль», «Хэрэглэгчийн эрхийг хамгаалах тухай хууль», «Засгийн газрын 406 дугаар тогтоол (2026)»; `minArticles` = 90 % of the article count seen in Chrome when researching, rounded down); `lawTitle(code: LawCode): string`; `RELEVANT_ARTICLES: Record<ContractType, string[]>` (article ids like `IH-232`); `CHECKLISTS: Record<ContractType, string[]>` (Mongolian items, phrased as things to check, never as legal claims); `requiredArticleIds(): string[]` (union).

Research step (the plan cannot decide this): read the laws in Chrome and choose articles — general contract/obligation rules and penalties (`IH`) for every type; sale for `vehicle` and `apartment`; lease/rent for `rental`; loan for `loan`; work-contract/construction-related and ZG406 for `apartment`; employment contract, probation, working time, wages, leave, termination (`HT`) for `employment`; consumer-protection articles on contracts with sellers for `apartment`, `vehicle`, `loan`. Record the chosen ids with one line each in the commit message.

- [ ] **Step 1: Write the failing test**: every id matches `/^(IH|HT|HEHT|ZG406)-\d+(\/\d+)?$/`; every type has ≥ 1 article and ≥ 5 checklist items; `other` includes the general contract articles; `requiredArticleIds()` has no duplicates; no checklist item contains «хуульд заасан» (checklists are not legal claims).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Research in Chrome (`get_page_text` / JS on the four law pages), then write the lists.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: хуулийн эх сурвалж, төрөл бүрийн заалт, шалгах жагсаалт`.

### Task 4: Segmentation and verification (the truth layer)

**Files:**
- Create: `lib/geree/verify.ts`
- Test: `tests/geree/verify.test.ts`

**Interfaces:**
- Consumes: types (Task 1), `lawTitle` (Task 3).
- Produces:
  - `segmentTranscript(pages: TranscriptPage[]): Segment[]` — split each page on blank lines and numbered-clause starts (`^\d+(\.\d+)*[.)]\s`), merge fragments < 40 chars into the next, ids `S1…` in order, keep `page`.
  - `normalizeForMatch(s: string): string` — NFC, lowercase, map Latin look-alikes to Cyrillic (`a→а, c→с, e→е, o→о, p→р, x→х, y→у, k→к, m→м, t→т, h→н, b→в` only when the string is mostly Cyrillic), unify quotes/dashes/apostrophes, drop soft hyphens and zero-width chars, collapse whitespace.
  - `verifyReport(raw: RawReport, segments: Segment[], articles: LawArticleData[]): VerifiedReport` — rules below.
  - `LAW_WORDS = /хуул|хууль бус|зөрч|хүчин төгөлдөр бус/i` (used by the advice-guard).
- Rules (not determined by the signature):
  - A quote is valid iff `normalizeForMatch(segment.text)` contains `normalizeForMatch(quote.text)`, the quote has ≥ 12 normalized chars, and starts/ends on a word boundary. Invalid quotes are removed; a finding with no valid quote is dropped.
  - A law ref is valid iff its `articleId` is in `articles`; if `paragraph` is given it must exist in that article; if `quote` is given it must be contained (normalized) in that paragraph/article. Valid refs become `VerifiedLawRef` with the official paragraphs (the cited paragraph only when given, else all).
  - `basis = "law"` iff ≥ 1 valid law ref; else `"advice"`. Advice-guard: if `basis === "advice"` and `LAW_WORDS` matches `explanation` or `recommendation`, mark the item `needsReview` (internal) — Task 9 sends it to the review pass and drops it if still matching after review.
  - Missing items: dropped if any normalized `searchTerms` (≥ 4 chars) occurs in the full contract text; dropped if `searchTerms` is empty.
  - `riskLevel` = highest severity among kept findings, `"low"` if none; `top` = titles of the first 3 kept findings sorted by severity (high→low, stable).
  - `dropped` counts every removal.
- [ ] **Step 1: Write the failing tests** (one `it` each):
  - genuine quote with different line breaks/spaces → kept;
  - quote with «» vs "" and soft hyphen → kept;
  - quote using Latin `o`/`e` in a Cyrillic sentence → kept;
  - quote not in the segment → removed, finding without quotes dropped, `dropped.findings === 1`;
  - quote shorter than 12 chars → removed;
  - quote cutting a word in half (`гүйцэтгээгү`) → removed;
  - law ref to an article not provided → removed, finding becomes `basis "advice"`;
  - law ref with paragraph `232.4` and a quote from that paragraph → kept with official text; same quote attributed to `232.1` → removed;
  - advice finding whose explanation says «хууль бус» → `needsReview` true;
  - missing item whose search term appears in the contract → dropped;
  - `riskLevel`/`top` ordering;
  - `segmentTranscript` on two pages with numbered clauses → ids sequential, pages preserved, no empty segments.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: хэсэглэл, ишлэл/хуулийн лавлагаа шалгагч`.

### Task 5: Store (interface, memory adapter, Prisma schema + migration + adapter)

**Files:**
- Create: `lib/geree/store.ts` (interface), `lib/geree/store-memory.ts`, `lib/geree/store-prisma.ts`
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261214090000_geree/migration.sql` (hand-written in the style of `20261108064257_init`; TEXT for status/type/lawCode, JSONB, BYTEA, TIMESTAMP(3))
- Test: `tests/geree/store-memory.test.ts`

**Interfaces:**
- Produces:
  - `CheckRecord {id; tokenHash; type; status; pageCount; priceMnt; wirePaymentId: string|null; wireCheckedAt: Date|null; paidAt: Date|null; reuploadUsed: boolean; attempts: number; lockedUntil: Date|null; transcript: TranscriptPage[]|null; report: VerifiedReport|null; error: string|null; test: boolean; usage: Usage|null; createdAt; updatedAt; doneAt: Date|null}`.
  - `StoredFile {index: number; mime: "image/jpeg"|"image/png"|"application/pdf"; bytes: Uint8Array}`.
  - `LawSourceRecord {code: LawCode; title; url; syncedAt: Date|null; articleCount: number; error: string|null; errorAt: Date|null}`.
  - `interface GereeStore { createCheck(i: {id; tokenHash; type; priceMnt; pageCount; files: StoredFile[]; test?: boolean; status?: CheckStatus}): Promise<CheckRecord>; getById(id): Promise<CheckRecord|null>; getByTokenHash(h): Promise<CheckRecord|null>; update(id, patch: Partial<CheckRecord>): Promise<CheckRecord>; claim(id, from: CheckStatus[], to: CheckStatus, leaseMs: number, now: Date): Promise<CheckRecord|null>; files(id): Promise<StoredFile[]>; replaceFiles(id, files: StoredFile[]): Promise<void>; deleteFiles(id): Promise<void>; listUnpaidOlderThan(t: Date): Promise<CheckRecord[]>; listDoneOlderThan(t: Date): Promise<CheckRecord[]>; listRecent(limit: number): Promise<CheckRecord[]>; replaceLaw(code: LawCode, meta: {title; url; syncedAt: Date}, articles: LawArticleData[]): Promise<void>; lawSources(): Promise<LawSourceRecord[]>; articles(ids: string[]): Promise<LawArticleData[]>; recordLawError(code: LawCode, error: string, at: Date): Promise<void> }`.
  - `memoryStore(): GereeStore`, `prismaStore(prisma: PrismaClient): GereeStore`.
- Prisma models: `ContractCheck` (fields above; `@@index([status, createdAt])`, `tokenHash @unique`, `wirePaymentId @unique`), `ContractFile` (`checkId` FK cascade, `index`, `mime`, `bytes Bytes`, `size Int`, `@@unique([checkId, index])`), `LawSource` (`code @id`), `LawArticle` (`id @id`, `lawCode`, `number`, `title`, `paragraphs Json`, `text`, `sourceUrl`, `fetchedAt`, `@@index([lawCode])`).
- `claim` contract: atomic; succeeds only if `status ∈ from` and (`lockedUntil` is null or `< now`); sets `status = to`, `lockedUntil = now + leaseMs`, `attempts += 1`. Prisma: `updateMany` with that `where`, then read.

- [ ] **Step 1: Write the failing tests** (memory store): create/get by token hash; `claim` succeeds once and a second immediate `claim` returns `null`; `claim` after `lockedUntil` passes succeeds and increments `attempts`; `deleteFiles` empties `files`; `replaceLaw` replaces only that law's articles; `articles(["IH-232","X-1"])` returns one.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement interface + memory adapter; then Prisma schema, migration SQL, Prisma adapter.
- [ ] **Step 4:** Run → PASS. Verify the SQL: `service postgresql start`, create a scratch DB, apply `20261108064257_init`, `20261130090000_order_addons`, then the new file with `psql -v ON_ERROR_STOP=1` → exit 0; `pnpm exec prisma validate` → valid; `pnpm typecheck` clean (Prisma client regenerated with the fake engine env from `claude/ochir-site-state.md`).
- [ ] **Step 5:** Commit `Гэрээ шалгагч: өгөгдлийн сан (store), migration`.

### Task 6: Wire client (site copy)

**Files:**
- Create: `lib/geree/wire.ts`
- Test: `tests/geree/wire.test.ts`

**Interfaces:**
- Produces: `WirePaymentIntent {id; amount; currency; status; metadata: Record<string,string>; expiresAt: number|null}`; `class WireApiError {status; code; param}`; `interface WirePort { createPaymentIntent(x: {amount: number; description: string; metadata: Record<string,string>; idempotencyKey: string}): Promise<WirePaymentIntent>; createCheckoutSession(x: {paymentIntentId; successUrl; cancelUrl; idempotencyKey}): Promise<{id: string; url: string}>; retrievePaymentIntent(id: string): Promise<WirePaymentIntent> }`; `wireClient(o: {apiKey: string; baseUrl?: string; allowedOperators?: string[]|null; fetchImpl?: typeof fetch}): WirePort`; `fakeWire(): WirePort & { pay(piId: string): void }` (in-memory; checkout URL points to `/geree/dev-pay?pi=<id>` for local runs).
- Behaviour is a port of `ochir-delivery/backend/src/subscriptions/wire.client.ts` (same endpoints, `Authorization: Bearer`, `Idempotency-Key`, `description` retry, https-only checkout URL, id regex `^[A-Za-z0-9_-]{3,128}$`, 15 s timeout, never log the key).
- [ ] **Step 1: Write the failing tests** with a stub `fetchImpl`: PI body `{amount:15000, currency:"MNT", description, metadata}` + headers; 400 on `description` retries without it using key `<k>-nd`; non-https checkout URL → `WireApiError("bad_url")`; bad id in retrieve → no request; network error → `status 0`; `allowed_operators` included only when set.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: Wire client`.

### Task 7: AI port (prompts, schemas, Anthropic adapter, fake)

**Files:**
- Create: `lib/geree/ai.ts`, `lib/geree/prompts.ts`, `lib/geree/pdf.ts`
- Test: `tests/geree/ai.test.ts`

**Interfaces:**
- Produces: `AiFile {mime; bytes}`; `interface GereeAi { transcribe(files: AiFile[]): Promise<{pages: TranscriptPage[]; language: "mn"|"other"; isContract: boolean; usage: Usage}>; analyze(i: {type: ContractType; segments: Segment[]; articles: LawArticleData[]; checklist: string[]}): Promise<{report: RawReport; usage: Usage}>; review(i: {findings: VerifiedFinding[]; segments: Segment[]; articles: LawArticleData[]}): Promise<{decisions: {findingId: string; action: "keep"|"drop"|"fix"; explanation?: string; recommendation?: string}[]; usage: Usage}> }`; `anthropicAi(o: {apiKey: string; model: string; client?: AnthropicLike}): GereeAi`; `fakeAi(script?: Partial<FakeAiScript>): GereeAi` (deterministic outputs built from the input, used locally and in tests); `splitPdf(bytes: Uint8Array, maxPages: number): Promise<Uint8Array[]>`, `pdfPageCount(bytes): Promise<number>` (pdf-lib).
- Decisions the code does not determine:
  - Each call uses a forced tool (`tool_choice: {type: "tool", name}`) — `submit_transcript`, `submit_report`, `submit_review` — and the tool input is validated with zod; one retry on validation failure, then throw `AiOutputError`.
  - Transcription runs in batches of ≤ 5 pages (images in order; PDFs split with `splitPdf`); pages are renumbered globally. Instruction: copy text exactly as written, do not fix spelling, mark unreadable words `[уншигдахгүй]`, keep line breaks; report `language` and `isContract`. `unreadable` = count of `[уншигдахгүй]`.
  - Analysis prompt: Mongolian report language; contract given as `[S12 | х.3] text` lines; law given as `<article id="IH-232" title="Анз">` blocks with numbered paragraphs (marked `cache_control: ephemeral`); rules: every finding must quote the contract exactly with `segmentId`; any statement about law must go through `lawRefs` to the provided articles only; never mention law without a lawRef; missing items must list the `searchTerms` that were looked for; suggested wording in Mongolian; no claims about the counterparty's reliability.
  - Review prompt: for each finding decide keep/drop/fix by checking that quotes support the explanation and that cited paragraphs actually say what is claimed; `fix` may only rewrite `explanation`/`recommendation`; findings flagged `needsReview` must be fixed to remove legal claims or dropped.
  - `max_tokens`: transcription 16000, analysis 12000, review 6000.
- Before writing the adapter, load `anthropic-skills:product-self-knowledge` and confirm in docs.claude.com: model id `claude-opus-5-5`, PDF document blocks, image limits, forced tool_choice, prompt caching block format.
- [ ] **Step 1: Write the failing tests**: zod rejects a report finding without `quotes`; `anthropicAi` with a stub client sends tool_choice for `submit_report`, includes every article id text verbatim from input, includes `[S1 | х.1]`; transcription of 12 images makes 3 calls and returns pages 1–12; a malformed tool input is retried once then throws `AiOutputError`; `splitPdf` of a generated 12-page PDF returns 3 parts with 5/5/2 pages.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: AI (унших, шинжлэх, нягтлах)`.

### Task 8: Law sync

**Files:**
- Create: `lib/geree/laws/sync.ts`
- Test: `tests/geree/law-sync.test.ts`

**Interfaces:**
- Consumes: `parseLawHtml` (2), `LAW_SOURCES`, `requiredArticleIds` (3), `GereeStore` (5).
- Produces: `syncLaws(d: {store: GereeStore; fetchHtml: (url: string) => Promise<string>; now: () => Date; notify: (t: string) => Promise<void>}, codes?: LawCode[]): Promise<{code: LawCode; ok: boolean; count: number; error?: string}[]>`; `lawLibraryStatus(store): Promise<{ready: boolean; missing: string[]; sources: LawSourceRecord[]}>` (ready iff every `requiredArticleIds()` exists); `fetchLegalinfo(url): Promise<string>` (real fetch, 60 s timeout, `User-Agent: OchirGereeBot/1.0 (+https://ochirservice.com)`, rejects non-200 or < 50 kB).
- Rule: a parse with fewer than `minArticles` articles, or missing any required article of that law, is rejected → store untouched, `recordLawError`, Telegram «⚠️ Хуулийн сан шинэчлэгдсэнгүй: <title> — <reason>».
- Also produces `maybeAutoSync(d): Promise<void>` — runs `syncLaws` in the background when any source was never synced or `syncedAt` is older than 7 days (at most one run at a time; failures only notify). Task 9's `cleanup` calls it.
- [ ] **Step 1: Write the failing tests**: good fixture-built HTML → stored, `ok`; truncated HTML → old articles kept, error recorded, notify called once; `lawLibraryStatus` false until all required ids exist; `maybeAutoSync` fetches when `syncedAt` is 8 days old and not when 2 days old, and two concurrent calls fetch once.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: хуулийн сан татах`.

### Task 9: Service and job runner

**Files:**
- Create: `lib/geree/service.ts`, `lib/geree/deps.ts`, `lib/geree/token.ts`
- Modify: `lib/notify.ts` (export `notifyText(text: string): Promise<void>` sharing the `ORDER_WEBHOOK_URL` logic)
- Test: `tests/geree/service.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `newToken(): string`, `hashToken(t: string): string`.
  - `interface GereeDeps { store; ai; wire; now(): Date; notify(t: string): Promise<void>; siteUrl: string; priceMnt: number; checklists; relevant }`; `getDeps(): GereeDeps` (singleton from `gereeConfig()`).
  - `CheckView {id; type; typeLabel; status; pageCount; priceMnt; reuploadAvailable: boolean; report: VerifiedReport|null; transcript: TranscriptPage[]|null; createdAt: string; deleteAt: string|null; message: string|null}`.
  - `createCheck(d, i: {type: ContractType; files: StoredFile[]; test?: boolean}): Promise<{id: string; token: string}>`.
  - `viewByToken(d, token): Promise<CheckView|null>` — if `AWAITING_PAYMENT` with a PI and `wireCheckedAt` older than 10 s → re-check Wire; if paid → mark `PAID` and `kick`; if `PAID|READING|ANALYZING` with expired lease → `kick`.
  - `confirmById(d, id): Promise<CheckRecord|null>`; `startPayment(d, token): Promise<{url: string}>` (reuses an unexpired PI; idempotency key `geree-<id>-pi` / `geree-<id>-cs-<piId>`); `reupload(d, token, files): Promise<void>` (only `NEEDS_REUPLOAD` && `!reuploadUsed` → replace files, `PAID`, kick); `deleteCheck(d, token)`; `runJob(d, id): Promise<void>`; `kick(d, id): void` (fire-and-forget, logs only id + error class); `cleanup(d): Promise<{expired: number; purged: number}>` (runs at most hourly, triggered from `viewByToken`/`createCheck`).
  - `runJob` steps: claim `[PAID, READING, ANALYZING]` → `READING` (lease 10 min); if no transcript: transcribe; if `language !== "mn"` or not a contract or unreadable ratio > 15 % → `NEEDS_REUPLOAD` with `message` (if `reuploadUsed` already → `FAILED` + Telegram); else store transcript, **delete files**, → `ANALYZING`; segment; load `relevant[type]` articles; analyze; `verifyReport`; review the kept findings (+ `needsReview` ones); apply decisions; re-run the advice-guard, drop remaining `needsReview`; save `DONE`, `doneAt`. On AI error: release lease; after 3 attempts → `FAILED` + Telegram «⚠️ Гэрээ шалгалт амжилтгүй: <id>».
  - Telegram on payment: «💳 Гэрээ шалгалт: <tg(price)> орлоо — <typeLabel>, <pageCount> хуудас».
- [ ] **Step 1: Write the failing tests** (memory store + fakeAi + fakeWire, injected clock):
  - full lifecycle: create → startPayment → pay → viewByToken → DONE report; files deleted after transcription;
  - `startPayment reuses PI` (two calls → one PI);
  - `runJob runs once concurrently` (two parallel `runJob` → transcribe called once);
  - not Mongolian → `NEEDS_REUPLOAD`, reupload once → DONE; second failure → `FAILED`;
  - AI throws 3 times → `FAILED`, notify called, no contract text in the notify argument;
  - `cleanup keeps paid-but-unconfirmed` (25 h old AWAITING_PAYMENT whose PI is succeeded → becomes PAID, not EXPIRED); unpaid one → EXPIRED with files deleted; DONE older than 30 days → report and transcript null, status DELETED;
  - `deleteCheck` → DELETED, files and report gone, `viewByToken` returns status DELETED only.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: үйлчилгээ, ажил гүйцэтгэгч`.

### Task 10: API routes

**Files:**
- Create: `app/api/geree/route.ts`, `app/api/geree/[token]/route.ts`, `app/api/geree/[token]/pay/route.ts`, `app/api/geree/[token]/files/route.ts`, `lib/geree/upload.ts`
- Test: `tests/geree/upload.test.ts`, `tests/geree/routes.test.ts`

**Interfaces:**
- Produces: `parseUpload(form: FormData): Promise<{ok: true; files: StoredFile[]; pageCount: number} | {ok: false; status: number; error: string}>` — sniff magic bytes (JPEG `FF D8 FF`, PNG `89 50 4E 47`, PDF `%PDF-`); limits from Global Constraints; HEIC/other → 415 «Зөвхөн JPEG, PNG зураг эсвэл PDF оруулна уу»; mixed PDF+images → 400; PDF pages via `pdfPageCount`.
- `POST /api/geree` (multipart: `type`, `consent=1`, `files`) → 201 `{id, token}` + cookie `geree_<id>=<token>` (HttpOnly, Secure in production, SameSite=Lax, Path=/geree, 30 days); 503 «Түр хаалттай» when not open (keys missing or library not ready); 429 after 10 creates/hour/IP.
- `GET /api/geree/[token]` → `CheckView` (`Cache-Control: no-store`), 404 if unknown; `DELETE` → 204.
- `POST /api/geree/[token]/pay` → `{url}`; `POST /api/geree/[token]/files` → 204 (reupload).
- [ ] **Step 1: Write the failing tests**: HEIC bytes → 415; 21 images → 400; PDF with 21 pages → 400; valid 2 JPEGs → ok, pageCount 2; route create without consent → 400; create when closed → 503; GET unknown token → 404 (handlers invoked directly with `Request`, deps via memory/fake env).
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** PASS.
- [ ] **Step 5:** Commit `Гэрээ шалгагч: API`.

### Task 11: Customer pages

**Files:**
- Create: `app/geree/page.tsx`, `app/geree/[token]/page.tsx`, `app/geree/[token]/print/page.tsx`, `app/geree/r/[id]/page.tsx`, `app/geree/dev-pay/page.tsx` (renders only when `GEREE_DEV_FAKES=1`), `components/geree/UploadForm.tsx`, `components/geree/CheckPage.tsx`, `components/geree/ReportView.tsx`, `components/geree/storage.ts` (localStorage list `ochir-geree` of `{id, token, type, createdAt}`)
- Test: screenshots (no unit tests for markup)

Decisions: upload page = type chips → «Зураг авах» (`<input type=file accept="image/*" capture="environment" multiple>`) / «Файл сонгох» (images or PDF) → thumbnails with move-up/down/remove → two consent checkboxes → «15 000₮ төлөх» (creates check, then calls pay, then `location.assign(url)`); client resize with `createImageBitmap`/canvas, decode failure → inline error from Review Focus 1. Check page polls every 3 s until `DONE|FAILED|DELETED|EXPIRED|NEEDS_REUPLOAD`; shows link-save hint with copy button; `NEEDS_REUPLOAD` shows the message and an upload control. Report: summary card (risk badge + top 3), findings (severity, «Хуульд заасан»/«Зөвлөмж» badge, quote block with «х.N», explanation, official law text with legalinfo link, recommendation, suggested wording + «Хуулах»), missing items, questions, «Юуг шалгаагүй», collapsible «Бидний уншсан текст», disclaimer, «PDF болгох» (opens print view), «Одоо устгах» (confirm in-page, not `window.confirm`). All `/geree/*` metadata `robots: { index: false }`, `referrer: "no-referrer"`.
- [ ] **Step 1:** Implement pages and components.
- [ ] **Step 2:** Local run with fakes: `GEREE_DEV_FAKES=1 GEREE_STORE=memory GEREE_AI=fake GEREE_WIRE=fake` build + start; Playwright at 390 px: upload → dev-pay → report; screenshots of upload, waiting, report (top + a finding), print, reupload state; no console errors.
- [ ] **Step 3:** Commit `Гэрээ шалгагч: хэрэглэгчийн хуудсууд`.

### Task 12: Product page, nav, sitemap, FAQ, legal pages

**Files:**
- Create: `app/services/geree/page.tsx`, `app/services/geree/opengraph-image.tsx`, `components/geree/landing/*`
- Modify: `lib/nav.ts` (group `personal`), `app/sitemap.ts` (already maps groups — verify), `data/faq.ts` (category `geree`, 6–8 Q&A: what it checks, accuracy and its limits, privacy/retention, payment & re-upload, not legal advice, which contracts), `app/terms/page.tsx` (new section «Гэрээ шалгагч»), `app/privacy/page.tsx` (new section), `components/ServiceGroupNav.tsx` / Header / Footer if group handling is hard-coded to two groups.

Decisions: hero concept from Cannes-style "make the fine print big": a contract page in small type with one clause magnified under a lens and marked; headline «Гарын үсэг зурахаас өмнө» + subline «Гэрээгээ утсаараа оруул — эрсдэлтэй заалт, дутуу зүйл, засах саналыг 3 минутад»; 3 steps; sample report from a fictional rental contract labelled «Жишээ — зохиомол гэрээ» whose law quote is copied from the official text and checked in Chrome with `includes()`; price card `tg(15000)`; «Юу хийдэггүй» list; FAQ; CTA → `/geree`. Privacy text about Anthropic/Wire processing written only after checking Anthropic's current API data-use terms in their official docs.
- [ ] **Step 1:** Implement; **Step 2:** screenshots 390 px + 1280 px of the product page, header menu (mobile + desktop), footer; OG image render; **Step 3:** `pnpm typecheck && pnpm lint && pnpm build` (font mock env) clean; **Step 4:** commit `Гэрээ шалгагч: танилцуулга, цэс, FAQ, нөхцөл, нууцлал`.

### Task 13: Admin

**Files:**
- Create: `app/admin/geree/page.tsx`, `app/admin/geree/actions.ts`
- Modify: `app/admin/page.tsx` (link «Гэрээ шалгалт»)

Decisions: protected by `isAdmin()`; table of recent checks (created, type, status, pages, price, paid, attempts, error, test flag) — never transcript/report content; actions: «Дахин ажиллуулах» (FAILED → PAID + kick), «Туршилт» upload (creates `test: true` check directly in `PAID`, no Wire; shows its private link), law library panel (per law: article count, synced at, last error, «Шинэчлэх» → `syncLaws`), readiness line (keys present? library ready? → open/closed).
- [ ] **Step 1:** Implement; **Step 2:** screenshot with memory store; **Step 3:** commit `Гэрээ шалгагч: админ`.

### Task 14: System webhook — ignore site payments (`ochir-delivery`)

**Files:**
- Modify: `/home/claude/ochir-delivery/backend/src/subscriptions/shop-billing.service.ts` (`wireEvent`)
- Test: the existing spec file for `wireEvent` (find with `grep -rln "wireEvent" backend/src --include=*.spec.ts`), else `backend/src/subscriptions/wire-event-site.spec.ts`

**Interfaces:** `wireEvent` return type gains `'site'`. After `wirePi(piId)` and before the `test`/unknown branches: `if (pi.metadata.app === 'ochir-site') return 'site';` (no audit, no Telegram).
- [ ] **Step 1: Write the failing test**: succeeded PI with metadata `{app:"ochir-site", kind:"geree", ref:"x"}` → returns `'site'`, `telegram.send` not called, no `activityLog` write; unknown PI without `app` → still alerts (regression).
- [ ] **Step 2:** `npx jest <spec>` → FAIL. **Step 3:** implement. **Step 4:** full unit suite green.
- [ ] **Step 5:** Commit on a branch `site-payments` in `ochir-delivery`: `Wire webhook: сайтын (ochir-site) төлбөрийг чимээгүй алгасах`.

### Task 15: Accuracy set, final checks, hand-off

**Files:**
- Create: `scripts/geree-test-contracts.py` (reportlab, DejaVu Sans) → `test-contracts/*.pdf` (git-ignored) — one per type with planted issues and one clean contract; `docs/superpowers/specs/geree-eval.md` (planted issue list per contract + expected outcomes).

Planted issues (examples; final list written with the article texts from Task 3): rental with deposit never returned and no inventory act; apartment pre-order without completion date and penalty only for the buyer; loan with total penalty above 50 % of the unpaid obligation (contrast IH 232.4); employment contract with a probation clause longer than the labour law allows (exact limit from HT text); vehicle sale without odometer/defect disclosure; plus a clean contract that should produce no high-severity findings.
- [ ] **Step 1:** Generate PDFs; local fake run only checks plumbing.
- [ ] **Step 2:** Full verification: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` (font mock) in the site; jest in `ochir-delivery`. Self-review of the whole branch with superpowers:requesting-code-review's checklist (no subagent unless the user asks); fix Critical/Important with tests first.
- [ ] **Step 3:** Send the user screenshots; wait for approval.
- [ ] **Step 4 (after approval):** push site branch to `main` (auto-deploy) and `ochir-delivery` change; ask the user to run `railway up -s api -d` **before** opening the service, and to add `ANTHROPIC_API_KEY`, `WIRE_API_KEY` to the site service.
- [ ] **Step 5 (production, user logged into /admin in Chrome):** «Шинэчлэх» the law library and spot-check 5 articles against legalinfo.mn; run each test contract through «Туршилт»; record findings vs planted issues in `geree-eval.md` and the project doc; only then is the service open (readiness line green). If Railway cannot reach legalinfo.mn, stop and report.
