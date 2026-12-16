# Хувь хүнд — 2, 3-р шат Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax.

**Goal:** (2-р шат) «Гэрээ хийсэн» хаалга — хүн гэрээгээ оруулж, асуултад хариулж, 25 000₮ төлөхөд тайлан,
шаардлага, нэхэмжлэл гэрээний заалтын (тулгасан) ишлэлтэй гарна. (3-р шат) «Гэрээ хийх гэж байна» хаалгад 4 асуулт,
«Гэрээнд нэмэлт, өөрчлөлт оруулах санал» бичиг, «Танд юу тохиолдов?» нүүр, цэс.

**Architecture:** Хаалга 2 = гомдол v2 (`Complaint`) + `door: "signed"` + гэрээний файл (шинэ `ComplaintFile`) +
гэрээ шалгагчийн уншилт (`GereeAi.transcribe`, `segmentTranscript`) + гэрээний ишлэлийн тулгалт
(`normalizeForMatch`, `containsAtWordBoundary`) + «хуульд нийцэхгүй байж болох заалт»-ыг `GereeAi.review`-ээр
нягтлах. Үр дүн /gomdol/<token> (хоёр хаалганд нэг хуудас). Хаалга 1: `ContractCheck.context` (асуултын хариу)
analyze task-д; өөрчлөлтийн саналыг `VerifiedReport`-оос КОД бүтээнэ (нэмэлт AI дуудлагагүй).

**Tech Stack:** Next.js 14, TypeScript, Prisma/Postgres, zod, vitest (node env, test-imported components → `.ts` + `createElement`).

**Spec:** `docs/superpowers/specs/2026-12-16-huvi-hund-3-haalga-design.md` (Хаалга 2, Хаалга 1, Нүүр «Танд юу тохиолдов?»).

## Global Constraints
- Бүх зүйл үнэн зөв. Чөлөөт бичвэрт тоо зөвхөн хариулт + **тулгагдсан гэрээний заалтын сегмент**-ээс; хуулийн нэр,
  дугаар, гэрээний заалтын дугаарыг AI бичвэрт бичихгүй — програм тулгасан ишлэлээс харуулна.
- Маягтын хувийн мэдээлэл (нэр, РД, хаяг, утас) серверт очихгүй (одоогийнх). Гэрээний файл уншилт дуусмагц устна;
  transcript 30 хоног (гэрээ шалгагчтай ижил).
- Үнэ: хаалга 2 — `MARGAAN_PRICE_MNT`, анхдагч 25 000₮, 20 хүртэл хуудас (зураг ≤20 эсвэл нэг PDF ≤20 хуудас).
- Нуугдмал: `MARGAAN_ENABLED=1` хүртэл /margaan олон нийтэд хаалттай; `GEREE_V2=1` хүртэл хаалга 1-ийн асуулт,
  санал, нүүр, цэс харагдахгүй. Админ туршилт аль ч үед ажиллана. Нийтлэх commit анхдагчийг асаана (Railway env хэрэггүй).
- «AI загвар — хуулийн зөвлөгөө биш» хэвээр; хуульч бичсэн гэж хэзээ ч бичихгүй.
- `docs/superpowers/specs/geree-eval.md`-ийн commit хийгдээгүй өөрчлөлтийг хэзээ ч commit хийхгүй.

## Review Focus
1. Гэрээний ишлэл тухайн сегментэд биш, өөр сегментэд байвал → тэр сегментийн хуудсаар (geree-тэй адил), огт байхгүй бол хасна.
2. Гэрээ уншигдахгүй/гэрээ биш/монгол биш → NEEDS_REUPLOAD (нэг удаа), дахин бүтэлгүйтвэл FAILED + буцаалтын мессеж.
3. Засвар (revise) хаалга 2-т: transcript хадгалагдана, файл дахин нэхэхгүй; хаалга солигдохгүй.
4. Хаалга 3-ын амьд урсгал (JSON body, 15 000₮, 10 төрөлгүй) огт өөрчлөгдөхгүй — «purchase» төрөл зөвхөн хаалга 2-т.
5. 24 цаг төлөөгүй/устгасан/30 хоног — `ComplaintFile` ба transcript устана.

---

## Хэсэг A — 2-р шат «Гэрээ хийсэн»

### Task A1: Төрөл, асуулт, тохиргоо, DB
**Files:** `lib/gomdol/types.ts`, `lib/gomdol/v2/questions.ts`, `lib/gomdol/v2/input.ts`, `lib/gomdol/selection.ts`,
`lib/gomdol/config.ts`, `lib/gomdol/store.ts`, `lib/gomdol/store-memory.ts`, `lib/gomdol/store-prisma.ts`,
`prisma/schema.prisma`, `prisma/migrations/20261216210000_margaan/migration.sql`; tests `tests/gomdol/v2/margaan-input.test.ts`, `tests/gomdol/store-files.test.ts`.

**Interfaces (produces):**
- `DOORS = ["none","signed"] as const`, `type Door`; `DOOR_TYPES: Record<Door, ComplaintType[]>` (none = одоогийн 9; signed = 9 + `"purchase"`).
- `COMPLAINT_TYPES` + `"purchase"` (label «Орон сууц, машин, газар», hint «Захиалгат орон сууц, байр, байшин, газар, машин худалдан авсан»), `DEMANDS_FOR.purchase = ["refund","perform","compensation","discount","repair","cancel","other"]`.
- `COMPLAINT_STATUSES` + `"NEEDS_REUPLOAD"`.
- `CONTRACT_QUESTIONS`: `contractDate` (date, required, unknownAllowed), `contractClause` (text, заавал биш, example «4.2, 7.1 эсвэл “хүлээлгэж өгөх хугацаа”»). `Question.hideIn?: Door` (employment `contract` асуулт — signed-д нуух).
- `visibleQuestions(type, answers, door = "none")` — signed бол `CONTRACT_QUESTIONS` эхэнд, `hideIn === door`-ийг хасна.
- `evidenceFor(type, door)` — signed бол «гэрээ» гэсэн мөрүүдийг хасна. `EVIDENCE.purchase`, `QUESTIONS.purchase` (object choice, price, paid, dueDate, handed, problem, CONTACTED).
- `complaintInputV2Z`: `door: z.enum(DOORS).default("none")`, төрөл `DOOR_TYPES[door]`-д байх; асуулт door-оор.
- `GOMDOL_ARTICLES.purchase = [...GENERAL, ...LIMITATION, ...RELEVANT_ARTICLES.apartment ∪ property ∪ vehicle, ...HEHT]` (давхардалгүй); `gomdolRequiredIds(door = "none")` — хаалга 3-ын нээлттэй эсэх зөвхөн none төрлөөр.
- `GomdolConfig.signedPriceMnt` (MARGAAN_PRICE_MNT, 25000), `margaanEnabled` (MARGAAN_ENABLED === "1").
- `ComplaintRecord`: `door: Door`, `pageCount`, `reuploadUsed`, `transcript: TranscriptPage[] | null`; `GomdolStore.files/replaceFiles/deleteFiles`, `create({..., door, pageCount, files, transcript})`.
- Migration: `Complaint` + `door TEXT NOT NULL DEFAULT 'none'`, `pageCount INT NOT NULL DEFAULT 0`, `reuploadUsed BOOLEAN NOT NULL DEFAULT false`, `transcript JSONB`; `ComplaintFile` (id, complaintId FK cascade, index, mime, bytes, size, unique(complaintId,index)).

- [ ] Тест: signed input-д `contractDate` заавал, «Мэдэхгүй» болно; none input-д `purchase` төрөл → алдаа; signed-д employment `contract` асуулт харагдахгүй; evidenceFor signed-д «Хөдөлмөрийн гэрээ» байхгүй; config 25000/MARGAAN_ENABLED; memory store files/replace/delete. → FAIL
- [ ] Хэрэгжүүлэх → PASS; `npx tsc --noEmit` (Record<ComplaintType> бүх газар бөглөгдөнө).
- [ ] Commit.

### Task A2: AI — гэрээтэй бичих
**Files:** `lib/gomdol/v2/prompts.ts`, `lib/gomdol/ai.ts`, `lib/gomdol/deps.ts`, `lib/gomdol/service.ts` (GomdolDeps); test `tests/gomdol/v2/prompts.test.ts`.
**Interfaces:**
- `DRAFT_V2C_SCHEMA` = DRAFT_V2_SCHEMA + `contract: { terms: [{segmentId, quote, meaning}], conflicts: [{segmentId, quote, why, lawRef}] }`; `draftV2cZ`; `RawDraftV2` дээр `contract?`.
- `WRITE_V2_CONTRACT_RULES` (17–20): гэрээг зөвхөн сегментээс үгчлэн иш татах (≥5 үг); terms ≤6 (маргаанд хамаатай заалт); conflicts ≤4 (хуулийн заалттай зөрж болох — lawRef заавал, болзолтой «… байж болзошгүй»); бичвэрт гэрээний заалтын дугаар, хуудас бичихгүй («гэрээнд заасны дагуу»); гэрээнд байгаа тоог зөвхөн иш татсан заалтаас.
- `writeTaskV2(input, today, segments?)` — signed бол `<contract>` (segmentLines), «Third document …», `purchase` бол APARTMENT_BASIS-ын тайлбар (export хийнэ).
- `GomdolAi.writeV2({ input, articles, today, segments?, signal })`; fake: signed бол эхний сегментээс term, «ТЕСТ_ЗӨРЧИЛ» гэсэн хариултад conflict.
- `GomdolDeps.contractAi?: Pick<GereeAi, "transcribe" | "review">` (deps: гэрээ шалгагчийн AI — fake/anthropic).
- [ ] Тест: signed task-д `<contract>` ба «[S1 | х.1]», none task-д байхгүй; schema-д contract зөвхөн C хувилбарт → FAIL → хэрэгжүүлэх → PASS → commit.

### Task A3: Шалгалт — гэрээний ишлэл
**Files:** `lib/gomdol/v2/contract.ts` (шинэ), `lib/gomdol/v2/verify.ts`, `lib/gomdol/v2/types.ts`; test `tests/gomdol/v2/contract-verify.test.ts`.
**Interfaces:**
- `ContractTerm { segmentId, page, clause: string, quote, meaning }`, `ContractConflict { segmentId, page, clause, quote, why, law: VerifiedLawRef, lawQuote }`.
- `ComplaintResultV2.contract?: { terms: ContractTerm[]; conflicts: ContractConflict[]; dropped: { terms: number; conflicts: number } }`.
- `clauseOf(segment)` — сегмент «4.2.» / «4.2)» -оор эхэлбэл «4.2», үгүй бол "".
- `verifyContract(raw, segments, articles, allowed)` — ишлэл ≥12 тэмдэгт, сегментэд (үгүй бол бусад сегментэд) word-boundary-тай; conflict-ийн lawRef `verifyLawRefs` + ишлэлтэй; meaning/why цэвэрлэгээ (LAW_TALK, дугаар, тоо = allowed ∪ тухайн сегментийн тоо).
- `verifyDraftV2(draft, input, articles, procedure, segments?)` — signed бол эхлээд contract, дараа чөлөөт бичвэрийн allowed-д тулгасан сегментүүдийн тоо нэмнэ; хавсралтын эхэнд «Гэрээний хуулбар».
- `applyConflictReview(result, decisions)` — drop/fix.
- [ ] Тест: зохиосон ишлэл хасагдана; өөр сегментэд байвал тэр хуудас; clause «4.2»; хуулийн ишлэлгүй conflict хасагдана; гэрээний тоо (тулгасан сегментээс) бичвэрт үлдэнэ, бусад «[…]»; review drop → хасагдана → FAIL → хэрэгжүүлэх → PASS → commit.

### Task A4: Үйлчилгээ — файл, уншилт, дахин оруулах
**Files:** `lib/gomdol/service.ts`, `lib/geree/service.ts` (`transcriptProblem`, `PROBLEM`-ийг `lib/geree/transcript.ts` руу гаргах); test `tests/gomdol/v2/margaan-service.test.ts`.
**Interfaces:**
- `createComplaint(d, { input, files?, transcript?, test? })` — signed: үнэ `d.signedPriceMnt`, `pageCount`; none: одоогийнх.
- `runJob`: signed ба transcript null → файл → `contractAi.transcribe` (lease сунгана) → асуудал бол `needsReupload` (файл устгана; reuploadUsed бол FAILED) → transcript хадгалж файл устгана → бичих → шалгах → conflict байвал `contractAi.review` → DONE.
- `reuploadComplaint(d, token, files)` — зөвхөн NEEDS_REUPLOAD, нэг удаа.
- `ComplaintView`: `door`, `reading` (signed ба transcript null, WRITING/PAID), `reuploadAvailable`.
- delete/expire/purge → `deleteFiles`, transcript null. `startPayment` тайлбар «Маргаан (гэрээ хийсэн) — …». `piMatches` kind "gomdol" хэвээр.
- [ ] Тест (memory store + fake AI): signed бүтэн урсгал DONE, contract.terms > 0, файл устсан; уншигдахгүй → NEEDS_REUPLOAD → reupload → DONE; 2 дахь удаа → FAILED; revise transcript хадгална; none урсгал өөрчлөгдөөгүй (одоогийн тестүүд ногоон) → commit.

### Task A5: API, админ туршилт
**Files:** `app/api/gomdol/route.ts`, `app/api/gomdol/[token]/reupload/route.ts` (шинэ), `app/admin/gomdol/test/route.ts`, `app/admin/gomdol/TestForm.tsx`; test `tests/gomdol/v2/margaan-api.test.ts`.
- POST /api/gomdol: `multipart/form-data` → `input` (JSON), `consent`, `files` (`parseUpload`); door signed байх ёстой; `margaanEnabled`-гүй бол 403 «Одоогоор нээгдээгүй». JSON → одоогийнх (signed-ийг JSON-оор хүлээхгүй).
- Reupload: multipart `files`.
- Админ туршилт: v2 JSON + «Гэрээний текст» (хуудсыг `---` мөрөөр) → transcript-тэй signed гомдол (файлгүй).
- [ ] Тест: multipart signed → 200 + priceMnt 25000; flag-гүй → 403; JSON signed → 400 → commit.

### Task A6: Бичиг баримт
**Files:** `lib/gomdol/v2/docs.ts`; test `tests/gomdol/v2/docs.test.ts`.
- Тайлан (signed): «ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ» — terms (заалт/хуудас, «ишлэл», утга) + «Хуульд нийцэхгүй байж болох заалт» (ишлэл, яагаад, хуулийн текст); дараагийн бүлгүүд дугаараа шилжинэ (ДОЛОО хүртэл).
- Шаардлага: фактын дараа заалт бүрт «Гэрээний 4.2 дахь заалтад «…» гэж заасан.» (дугааргүй бол «Гэрээний 3 дугаар хуудсанд …»), хамгийн ихдээ 3.
- Нэхэмжлэл: үндэслэлд «Гэрээний холбогдох заалт:» мөрүүд; хавсралтын эхэнд «Гэрээний хуулбар».
- [ ] Тест: бүлгийн дараалал, заалтын мөр, хавсралт → commit.

### Task A7: UI
**Files:** `components/gomdol/v2/Wizard.tsx`, `app/margaan/page.tsx` (+ layout), `components/gomdol/ComplaintPage.tsx`, `components/gomdol/v2/ResultV2.tsx` (тайлан нь docs-оос), `lib/gomdol/v2/local.ts`.
- Wizard `door` prop: signed бол төрлийн жагсаалт DOOR_TYPES.signed, «extra»-гийн дараа «Гэрээгээ оруулна уу» (PagePicker), хянах хэсэгт «Гэрээ: N хуудас», multipart илгээлт, ноорог `ochir-margaan-draft` (файл ноорогт орохгүй — сэргээвэл дахин сонгуулна). Засварт upload алхам байхгүй.
- /margaan: гарчиг «Гэрээ хийсэн — маргаан», 25 000₮, хаалттай үед мессеж.
- ComplaintPage: `reading` → «Гэрээг уншиж байна…», NEEDS_REUPLOAD → мессеж + PagePicker + «Дахин оруулах».
- Хадгалсан жагсаалтад «Гэрээ хийсэн · <төрөл>».
- [ ] Локал build + Playwright: /margaan бүтэн урсгал (fake AI, fake Wire) утас/компьютер, NEEDS_REUPLOAD → commit.

## Хэсэг B — 3-р шат

### Task B1: Хаалга 1-ийн асуулт
**Files:** `prisma/schema.prisma` + migration `20261216220000_geree_context`, `lib/geree/types.ts` (`CheckContext`), `lib/geree/store*.ts`, `lib/geree/service.ts`, `lib/geree/prompts.ts`, `app/api/geree/route.ts`, `components/geree/UploadForm.tsx`, `app/admin/geree/*` (гэрээний текстээр туршилт); tests.
- `CheckContext { party: string; partyKind: "org"|"person"|""; side: string; amountMnt: number|null; worry: string }` (бүгд заавал биш, урт хязгаартай); `ContractCheck.context JSONB`.
- `analyzeTask(type, checklist, segments, context?)` — `<person>` хэсэгт асуултын хариу; «focus first on the worry; side = whose interests» дүрэм.
- UploadForm (GEREE_V2 үед): төрөл → 4 асуулт («Хэнтэй гэрээ байгуулах гэж байна вэ?», «Та аль тал нь вэ?», «Гэрээний дүн», «Юунд санаа зовж байна вэ?») → хуудас.
- [ ] Тест: context zod, task-д `<person>`, хоосон context-д хэсэг байхгүй → commit.

### Task B2: «Гэрээнд нэмэлт, өөрчлөлт оруулах санал»
**Files:** `lib/geree/proposal.ts` (шинэ), `components/geree/ProposalDocument.tsx`, `components/geree/ReportView.tsx`/`CheckPage.tsx`; test `tests/geree/proposal.test.ts`.
- `proposalModel(report, context, type, me, date)` — зөвхөн `suggestedText`-тэй findings (заалт солих: «… гэсэн заалтыг дараах байдлаар өөрчлөх: «…»») ба missing (нэмэх); хүлээн авагч = context.party эсвэл «[Нөгөө тал]»; гарын үсэг, огноо; санал байхгүй бол бичиг гаргахгүй.
- Тайлангийн хуудсанд «Тайлан · Санал» таб, «Хэвлэх / PDF», «Хуулах»; Me (хөтөч) — гомдолтой нэг.
- [ ] Тест: зөвхөн тулгасан ишлэл, дараалал, хоосон үед null → commit.

### Task B3: «Танд юу тохиолдов?» нүүр, цэс
**Files:** `app/services/huvi-hund/page.tsx`, `components/huvi/DoorChooser.tsx`, `lib/nav.ts`, `components/home/ServiceDoors.tsx`, `app/sitemap.ts`.
- 3 карт (жишээ 3–4, үнэ, линк /geree, /margaan, /gomdol), «Мэдэхгүй байна» → «Энэ асуудлаар бичгээр гэрээ байгуулсан уу?» (Тийм, гарын үсэг зурсан → /margaan; Үгүй, одоо зурах гэж байна → /geree; Бичгээр гэрээ байхгүй → /gomdol).
- GEREE_V2-гүй үед хуудас 404, цэс хуучнаараа; нийтлэх commit-д цэсийн «Хувь хүнд» → /services/huvi-hund.
- [ ] Playwright зураг → commit.

## Хэсэг C — Туршилт, нийтлэх
- [ ] Бүх тест, tsc, lint, build. Нуугдмал push (хэрэглэгчийн зөвшөөрлөөр). Production админ: хаалга 2 — 5+ гэрээ (түрээс, орон сууц, хөдөлмөр, засвар, зээл) бодит AI; хаалга 1 — context-тэй 2 гэрээ. Гаралтыг уншиж зохиосон зүйлгүйг шалгах.
- [ ] Нийтлэх commit: анхдагч асаалттай, FAQ, нөхцөл, нууцлал, танилцуулга; AI туслахын мэдлэг (ochir-delivery). Зураг → зөвшөөрөл → push.
