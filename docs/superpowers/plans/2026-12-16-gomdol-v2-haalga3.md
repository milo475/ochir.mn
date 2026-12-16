# Хаалга 3 «Гэрээ хийгээгүй» (Гомдол v2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one-page complaint form with a step-by-step wizard whose answers produce three verified documents — report (тайлан), demand letter (шаардлага) and court claim (нэхэмжлэл; for employment: an application to the labor dispute commission) — at 15 000₮.

**Architecture:** Extend the existing `lib/gomdol` pipeline with a v2 input/result (stored in the same `Complaint.input`/`result` JSON columns, `v: 2` / `version: 2`). One AI call returns all document parts as JSON; a code verification layer keeps only what is backed by the person's answers or by official law text. Questions are data. Personal identifiers stay in the browser and are merged into the documents there. v2 ships in two stages: A) behind `GOMDOL_V2` (public still v1, admin can test with the real AI); B) after the user approves screenshots, v2 becomes the public flow with the new price and copy.

**Tech Stack:** Next.js 14, TypeScript, zod, Tailwind, Prisma/Postgres, vitest, Anthropic structured outputs (`jsonCaller`).

**Spec:** `docs/superpowers/specs/2026-12-16-huvi-hund-3-haalga-design.md` (+ `2026-12-15-gomdol-bichih-design.md` rules still apply).

## Global Constraints

- Everything stated as law must be official legalinfo.mn text (library + `verifyLawRefs`) or a value verified on 2026-12-16 and shown with its source and date (fee table, court names).
- Never write in a document a number, date or name the person did not give — `[…]` placeholder + `missingInfo`.
- Never fill a court name the law text does not settle: claim header stays «[шүүхийн нэр]»; the report lists candidates; the person picks in the browser.
- Personal identifiers (овог, эцэг/эхийн нэр, нэр, РД, хаяг, утас, и-мэйл) never leave the browser: not in the API body, not in the AI prompt. The server zod schema strips unknown keys.
- Footer on every document: «AI загвар — хуулийн зөвлөгөө биш». Never «хуульч бичсэн», «ялна», «100%».
- v1 complaints keep rendering (30-day retention). v1 public form stays until stage B.
- Price change and public copy changes land only in stage B (after the user's approval of screenshots).
- Do not commit `docs/superpowers/specs/geree-eval.md`; commit by path.

## Verified facts (2026-12-16, legalinfo.mn)

- ИХШХШТХ (lawId 302, in force): 62.1 claim contents (court; plaintiff овог, эцгийн нэр, нэр, хаяг; defendant same / legal entity name, address; grounds, demands, evidence; value; attachment list); 62.2 fee receipt (or exemption request); 62.3 copies = number of defendants; 63.1.1/63.1.3 value = money claimed / sum of demands; 14.1 defendant's residence court; 14.2 legal entity → where it operates or its management is; 65.1.3 refused if a statutory pre-trial procedure was skipped; 65.1.9 refused if defendant's address unclear; 75¹.1 special procedure for money claims ≤ 20× monthly minimum wage (contracts, wages, damage). 19.1 (current): district courts hear all civil cases at first instance; a 2026 draft would route special-procedure cases to the simplified court — not law yet.
- Улсын тэмдэгтийн хураамжийн тухай (lawId 515) 7.1.1: 0–130 000 → 4 550; 130 001–650 000 → 4 550 + 3% over 130 000; 650 001–1 300 000 → 20 150 + 2.4% over 650 000; 1 300 001–13 000 000 → 35 750 + 1.6% over 1 300 000; >13 000 000 → 222 950 + 0.5% over 13 000 000. 7.1.2 non-property: 70 200. 41.2 court may defer/exempt/reduce.
- Шүүх байгуулах тухай (2024, lawId 17140721145671): «Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх»; «Баянгол, Хан-Уул, Сонгинохайрхан дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх»; «Багахангай, Налайх дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх»; «Багануур дүүргийн Иргэний хэргийн анхан шатны шүүх»; «Дүүргийн Эрүү, Иргэний хэргийн хялбар ажиллагааны анхан шатны тойргийн шүүх» (Баянгол, Баянзүрх, Сонгинохайрхан, Сүхбаатар, Чингэлтэй, Хан-Уул).
- Хөдөлмөрийн тухай (2021) 154.2: first to the employer's хөдөлмөрийн эрхийн маргаан таслах комисс, or (no commission) the сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо — within 30 days of a dismissal/transfer decision (154.2.1), otherwise 90 days (154.2.2); 154.8 court within 10 working days after the committee; 158.1 the few disputes that go straight to court.
- Иргэний хууль 75 «Хөөн хэлэлцэх ерөнхий болон тусгай хугацаа» (75.1 ten years), 76 counting.

## Review Focus

1. A person who answers «Мэдэхгүй» to most questions → documents still render with `[…]`, follow-up questions ask for the gaps; nothing invented.
2. Amount typed as «450,000», «450 000₮», «450000» → one canonical number; the claim value and fee use it; the AI's «450 000» survives verification.
3. Dates: answers «2026-11-03» and the AI writing «2026 оны 11 дүгээр сарын 3» → not replaced by `[…]` (leading zeros).
4. Employment dispute → third document is the commission/committee application, never a court claim; dismissal shows the 30-day limit.
5. A v1 complaint opened after stage A deploy → renders exactly as before; revise of a v1 complaint still uses the v1 form.

---

### Task 1: Law library additions

**Files:**
- Modify: `lib/geree/types.ts` (`LAW_CODES` + `"IHSH"`), `lib/geree/laws/sources.ts`, `lib/gomdol/selection.ts`, `lib/geree/dev-seed.ts`
- Test: `tests/gomdol/selection.test.ts`

**Interfaces:**
- Produces: `PROCEDURE_ARTICLES: string[]` = `["IHSH-14", "IHSH-62", "IHSH-65", "IHSH-75¹"]` (optional — never in `gomdolRequiredIds()`); `GOMDOL_ARTICLES` gains `IH-75`, `IH-76` for all non-employment types and `IH-298` for rental.

- [ ] Step 1: tests — `LAW_SOURCES` has `{ code: "IHSH", lawId: "302", minArticles: 150 }`; `gomdolRequiredIds()` contains `IH-75` and no id starting `IHSH-`; `GOMDOL_ARTICLES.rental` contains `IH-298`; `GOMDOL_ARTICLES.employment` does not contain `IH-75`.
- [ ] Step 2: run `npx vitest run tests/gomdol/selection.test.ts` → FAIL.
- [ ] Step 3: implement; dev seed gets short real paragraphs for IHSH-14 (14.1, 14.2), IHSH-62 (62.1–62.3), IH-75 (75.1) copied from today's reading.
- [ ] Step 4: run → PASS; `npx tsc --noEmit` → 0.
- [ ] Step 5: commit.

### Task 2: Fee and court lookups

**Files:** Create `lib/gomdol/v2/fee.ts`, `lib/gomdol/v2/courts.ts`; Test `tests/gomdol/v2/fee.test.ts`, `tests/gomdol/v2/courts.test.ts`

**Interfaces:**
- `courtFeeMnt(valueMnt: number): number` — 7.1.1 table, rounded to whole tögrög (Math.round).
- `NON_PROPERTY_FEE_MNT = 70200`; `FEE_SOURCE = { law: "Улсын тэмдэгтийн хураамжийн тухай хууль", paragraph: "7.1.1", url, checked: "2026-12-16" }`.
- `UB_DISTRICTS` (9, Mongolian names) and `type District = (typeof UB_DISTRICTS)[number] | "other"`.
- `courtsFor(d: District): { civil: string; simplified: string | null } | null` — null for "other".

- [ ] Step 1: tests — fee(0)=4550, fee(130000)=4550, fee(130001)=4550 (rounds 0.03), fee(450000)=14150, fee(650000)=20150, fee(1300000)=35750, fee(13000000)=222950, fee(20000000)=257950; courtsFor("Баянзүрх").civil is the Баянзүрх-Сүхбаатар-Чингэлтэй name, `.simplified` the хялбар ажиллагааны name; Налайх → simplified null; Багануур civil «Багануур дүүргийн Иргэний хэргийн анхан шатны шүүх»; "other" → null.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 3: Question sets and v2 input

**Files:** Create `lib/gomdol/v2/questions.ts`, `lib/gomdol/v2/input.ts`; Test `tests/gomdol/v2/input.test.ts`

**Interfaces:**
- `Question = { id; label; help?; example?; kind: "text" | "long" | "date" | "money" | "choice" | "yesno"; options?: string[]; required: boolean; unknownAllowed: boolean; showIf?: { id: string; is: string } }`.
- `QUESTIONS: Record<ComplaintType, Question[]>` — type-specific facts (spec «Асуултын багц»); every type ends with `contacted` (yesno, required), `contactedDate` (date, showIf contacted=Тийм), `contactedAnswer` (long, showIf contacted=Тийм). Employment adds `commission` (choice: «Байгаа», «Байхгүй», «Мэдэхгүй»).
- `EVIDENCE: Record<ComplaintType, string[]>` checklist labels.
- `UNKNOWN = "Мэдэхгүй"`.
- `complaintInputV2Z` → `ComplaintInputV2 = { v: 2; type; party: { name; kind: "org" | "person"; district: District; address; regNo; phone }; answers: Record<string, string>; evidence: string[]; evidenceOther; demands: { id: Demand; amount: number | null }[]; demandOther; extra; followUps: { q: string; a: string }[] }`. Unknown keys stripped. Money parsed by `parseMoney("450,000₮") → 450000` (null for UNKNOWN/empty). Dates `YYYY-MM-DD` or UNKNOWN.
- `visibleQuestions(type, answers): Question[]`; `inputErrorV2(e): string` (one Mongolian sentence naming the step).
- `allowedNumbers(input): Set<string>` — every number in answers, party, amounts, followUps, extra; dates split; each integer also without leading zeros.
- `claimValueMnt(input): number | null` — sum of demand amounts (63.1.3), null if none.

- [ ] Step 1: tests — required missing → error; UNKNOWN accepted only where `unknownAllowed`; hidden question (showIf false) not required and dropped from `answers`; `me`/`rd` keys stripped; amounts parsed; `allowedNumbers` has "3" for "2026-11-03" and "450000" for «450 000₮»; `claimValueMnt` sums 450000+50000.
- [ ] Step 2 FAIL → Step 3 implement → Step 4 PASS → Step 5 commit.

### Task 4: AI contract (prompt, schema, fake)

**Files:** Create `lib/gomdol/v2/prompts.ts`; Modify `lib/gomdol/ai.ts` (add `writeV2`), `lib/gomdol/types.ts` (`RawDraftV2`, `ComplaintResultV2`, `ComplaintInputAny`); Test `tests/gomdol/v2/prompts.test.ts`

**Interfaces:**
- `DRAFT_V2_SCHEMA`, `draftV2Z` with fields: `ok, reason, summary, keyPoints[≤3], timeline[{date, text}], facts[], legal[{claim, lawRef}≤5], letter{docTitle, addressee, subject, demands[], deadlineDays}, claim{subject, demands[]}, evidence{have[{item, proves}], missing[{item, where}]}, escalation[{body, note, lawRef}≤3], followUps[≤5], missingInfo[≤6]`.
- `WRITE_V2_SYSTEM` = v1 rules 1–12 adapted + new: claim demands in court style («… төгрөг гаргуулах», no amounts not given); employment → claim is an application to the commission/committee (154.2) and demands are phrased «… шийдвэрлэж өгнө үү»; followUps only for facts that change the documents; evidence.missing.where names where to get it in general terms (no invented bodies); never write the person's name, РД, address, phone (placeholders «[Нэхэмжлэгч]»).
- `writeTaskV2(input, today)` — person block lists `label: answer` for visible answered questions, party, evidence, demands with amounts, extra, followUps.
- `GomdolAi.writeV2(i: { input: ComplaintInputV2; articles; today; signal? }) → { draft: RawDraftV2; usage }`; fake builds a valid draft from answers (uses first real paragraph as legal quote).

- [ ] Step 1: tests — `writeTaskV2` contains every visible label and answer, never contains keys `me`, `rd`; contains «Мэдэхгүй» items as unknown; schema top-level `required` lists all properties.
- [ ] Step 2 FAIL → Step 3 → Step 4 PASS → commit.

### Task 5: Verification v2

**Files:** Create `lib/gomdol/v2/verify.ts`; Test `tests/gomdol/v2/verify.test.ts`

**Interfaces:**
- `verifyDraftV2(draft: RawDraftV2, input: ComplaintInputV2, articles: LawArticleData[], procedure: LawArticleData[]): ComplaintResultV2` reusing v1 helpers (`sanitizeNumbers`, `hasArticleNumber`, `verifyLawRefs`, sub-paragraph expansion — export them from `lib/gomdol/verify.ts`).
- `ComplaintResultV2 = { version: 2; kind: "court" | "labor"; summary; keyPoints; timeline; facts; legal: LegalPoint[]; procedure: LegalPoint[]; letter{…}; claim{ subject; demands; valueMnt; feeMnt; nonMoney: boolean }; district; courts; evidence; attachments; escalation; followUps; missingInfo; dropped }`.
- `procedure` = code-picked paragraphs (not AI): court kind → IHSH 14.1/14.2 (by party.kind), 62.1, 62.3, 65.1.3 when present; labor kind → HT 154.2 (+ .1/.2), 154.8.
- `attachments` = selected evidence labels + evidenceOther items (code), then for court kind «Шаардлага хүргүүлсэн бичгийн хуулбар», «Улсын тэмдэгтийн хураамж төлсөн баримт» (62.2).

- [ ] Step 1: tests — number not in answers → `[…]`; «2026 оны 11 дүгээр сарын 3» kept; legal with fake quote dropped; employment → kind "labor", no fee, procedure contains HT-154 paragraph 154.2; court kind fee = `courtFeeMnt(value)`; non-money only → feeMnt null, nonMoney true; followUps capped at 5 and stripped of article numbers.
- [ ] Step 2 FAIL → 3 → 4 PASS → commit.

### Task 6: Service, API, admin test

**Files:** Modify `lib/gomdol/config.ts` (`v2: env.GOMDOL_V2 === "1"`), `lib/gomdol/deps.ts`, `lib/gomdol/service.ts`, `app/api/gomdol/route.ts`, `app/api/gomdol/[token]/revise/route.ts`, `app/admin/gomdol/test/route.ts`, `app/admin/gomdol/TestForm.tsx`; Test `tests/gomdol/v2/service.test.ts`

**Interfaces:**
- `createComplaint` accepts `ComplaintInputAny`; `runJob` branches on `input.v === 2` → `ai.writeV2` → `verifyDraftV2` (procedure articles loaded best-effort with `inForce`).
- `revise(d, token, input: ComplaintInputAny)` — v2 complaint accepts only v2 input (type fixed); v1 only v1.
- POST /api/gomdol: v2 body accepted only when `config.v2`; v1 only when not.
- Admin test: textarea «v2 JSON» → `complaintInputV2Z` → test complaint.

- [ ] Step 1: tests (memory store + fake AI) — v2 create → runJob → DONE, `result.version === 2`; revise v2 with followUps → second run, `revisionUsed`; v1 still DONE with version 1; v2 revise of a v1 complaint → bad_state.
- [ ] Step 2 FAIL → 3 → 4 PASS → commit.

### Task 7: Document models and text renders

**Files:** Create `lib/gomdol/v2/docs.ts`; Test `tests/gomdol/v2/docs.test.ts`

**Interfaces:**
- `Me = { surname; parentName; givenName; rd; address; phone; email }` (browser only), `ME_PLACEHOLDER`.
- `claimModel(r, input, me, date, court: string | null)` → blocks in 62.1 order: court line («[шүүхийн нэр]» when null), title «НЭХЭМЖЛЭЛ», тэргүү, date/place, Нэхэмжлэгч, Хариуцагч, Нэхэмжлэлийн шаардлага, Нэхэмжлэлийн үнэ, Нэхэмжлэлийн үндэслэл (facts + legal), Нотлох баримт, Хавсаргасан баримт, signature «Нэхэмжлэгч: ……… /нэр/».
- `laborModel(...)` — «ӨРГӨДӨЛ» to commission («… -ийн Хөдөлмөрийн эрхийн маргаан таслах комисст») or committee («[дүүрэг]-ийн Хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд»).
- `demandLetterModel(r, me, date)` → existing `LetterModel` shape (reuse `LetterDocument`).
- `reportModel(r, input)` → chapters НЭГ–ЗУРГАА (spec).
- `renderClaim`, `renderReport`, `renderDemandLetter` plain text (copy button).

- [ ] Step 1: tests — claim block order equals 62.1 order; missing me → placeholders; value formatted «450 000 төгрөг»; labor model addressee by `commission` answer; report has 6 chapters and the fee line names its source and date.
- [ ] Step 2 FAIL → 3 → 4 PASS → commit.

### Task 8: UI — wizard and result page

**Files:** Create `components/gomdol/v2/Wizard.tsx`, `components/gomdol/v2/ResultV2.tsx`, `components/gomdol/v2/ReportDocument.tsx`, `components/gomdol/v2/ClaimDocument.tsx`, `lib/gomdol/v2/local.ts` (drafts + Me in localStorage); Modify `app/gomdol/page.tsx` (v2 when `config.v2`), `components/gomdol/ComplaintPage.tsx` (version 2 → ResultV2; v2 revise → Wizard prefilled + follow-up answers), `app/globals.css`.

- Wizard: one question per screen, progress «3 / 9», Буцах / Цааш, «Мэдэхгүй» chip where allowed, help + example under the label, review screen with «Засах» per step, pay button «15 000₮ төлөх» (price from server). Draft saved per step (30 days).
- Result: personal info panel (local only), tabs «Тайлан · Шаардлага · Нэхэмжлэл» («Өргөдөл» for labor), each with «PDF / Хэвлэх» (prints the active document only) and «Хуулах»; court picker (candidates from `r.courts`) fills the claim header locally; follow-up box (when revision available) sends answers as the one free revision.

- [ ] Step 1: `npx vitest run` all green, `tsc` 0, `next lint` clean, build 0.
- [ ] Step 2: local server with fakes (`GOMDOL_V2=1`) — Playwright: wizard end-to-end on phone 390px and desktop, result tabs, PDF of each document (A4), screenshots.
- [ ] Step 3: commit.

### Task 9: Stage A — real AI check (public unchanged)

- [ ] Push branch to main with `GOMDOL_V2` unset (public still v1; deploy auto). Verify public /gomdol unchanged; admin geree page shows IHSH synced (count ≥ 150).
- [ ] Admin «Туршилт» with v2 JSON: ≥1 case per type (9) + one vague case. Read every output: nothing invented, law quotes verified, numbers from answers, labor → application. Fix prompt/verify, repeat.
- [ ] Screenshots (phone + desktop + A4 PDF of the three documents) → user.

### Task 10: Stage B — publish after approval

- [ ] `config.v2` default on (code), `DEFAULT_PRICE_MNT = 15000`, landing /services/gomdol (new flow, 3 sample documents with fictional people), FAQ, terms §10, privacy §7.
- [ ] ochir-delivery bot knowledge/prompt/tests: price 15 000₮, «асуултад алхам алхмаар хариулна, тайлан + шаардлага + нэхэмжлэл»; user deploys api.
- [ ] Ask about editing the 12/15 FB/IG caption («10 000₮»).
- [ ] Push, verify live, update project docs.
