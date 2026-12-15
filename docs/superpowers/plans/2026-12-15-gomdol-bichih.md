# Гомдол бичих — хэрэгжүүлэх төлөвлөгөө

> Гүйцэтгэх: superpowers:executing-plans (inline). Алхам бүр тесттэй.

**Spec:** docs/superpowers/specs/2026-12-15-gomdol-bichih-design.md
**Салбар:** `gomdol-bichih` (main-аас). Тест: `npx vitest run`, `npx tsc --noEmit`, `npx next lint`, build (CLAUDE орчны mock-той).

## Global Constraints
- Үнэ анхдагч 10000₮ (`GOMDOL_PRICE_MNT`), `GOMDOL_ENABLED=1` хүртэл хаалттай; production-д fake adapter хэзээ ч үгүй.
- Хуулийн текст, зүйлийн дугаарыг код бичнэ; AI-ийн хуулийн лавлагаа бүр сангийн тексттэй тулгагдана.
- Гомдлын агуулга (баримт, үр дүн) log, Telegram-д орохгүй; нэр/утас сервер рүү явахгүй.
- Гэрээ шалгагчийн зан төлөв өөрчлөгдөхгүй (экспорт нэмэх, dev-pay чиглүүлэх, dev seed өргөтгөхөөс бусад).
- Монгол текст: энгийн, эелдэг; «→» холбоос сайтын одоогийн хэв маягтай.

## Review Focus
1. Хэрэглэгчийн бичээгүй тоо/огноо гомдолд орох — `sanitizeNumbers` «[…]» болгох ёстой.
2. AI-ийн өгүүлбэрт «254 дүгээр зүйл», «254.1-д» гэх мэт шалгагдаагүй дугаар — тэр зүйлийг хасах.
3. Хүчингүй хэсэг (`inForce`) ишлэгдэх.
4. Хоёр удаа засуулах, төлөгдөөгүй/устгасныг засуулах — 409.
5. Сангийн id дутуу үед нээлттэй мэт харагдах — хаалттай байх.

## Task 1: Гэрээ шалгагчийн хуваалцах экспорт
Files: lib/geree/ai.ts, lib/geree/verify.ts, lib/geree/laws/selection.ts, lib/geree/mn.ts, app/geree/dev-pay/page.tsx, lib/geree/dev-seed.ts
- `export function jsonCaller(client: AnthropicLike, model: string)` → `callJson` (одоогийн логик); `anthropicAi` үүнийг ашиглана.
- `export function anthropicClient(apiKey: string): AnthropicLike`.
- `verify.ts`: `export function verifyLawRefs(refs, articles: Map, dropped: { lawRefs: number })`, `export containsAtWordBoundary`.
- `selection.ts`: `export const GENERAL`, `export const CONSUMER`.
- `mn.ts`: `export function ordinalSuffix(num: string): "дүгээр" | "дугаар"`.
- dev-pay: `metadata.kind === "gomdol"` бол `/gomdol/r/<ref>`.
- dev-seed: гомдлын id-уудыг ч туршилтын текстээр дүүргэнэ.
Test: одоогийн 151 тест ногоон хэвээр.

## Task 2: Төрөл, хууль сонголт, тохиргоо
Files: lib/gomdol/types.ts, lib/gomdol/selection.ts, lib/gomdol/config.ts, tests/gomdol/selection.test.ts
- `COMPLAINT_TYPES = ["shop","service","work","employment","rental","loan","insurance","telecom","other"]`, `COMPLAINT_TYPE_LABEL`, `isComplaintType`.
- `DEMANDS = ["refund","replace","repair","discount","pay","compensation","cancel","perform","reinstate","other"]`, `DEMAND_LABEL`, `DEMANDS_FOR: Record<ComplaintType, Demand[]>`.
- `ComplaintInput { type; recipient; facts; demands: Demand[]; demandOther; evidence }`, `complaintInputZ` (recipient 2–200, facts 60–4000, demands ≥1 (эсвэл other бичсэн), demandOther ≤300, evidence ≤500).
- `COMPLAINT_STATUSES = AWAITING_PAYMENT, PAID, WRITING, NEEDS_REVISION, DONE, FAILED, EXPIRED, DELETED`.
- `GOMDOL_ARTICLES: Record<ComplaintType, string[]>` (spec-ийн хүснэгт), `gomdolRequiredIds()`.
- `gomdolConfig(env)`: `{ priceMnt, enabled, model }`.
Tests: id хэлбэр `^(IH|HT|HEHT|DT|HHT)-\d+[¹²³]?$`, давхардалгүй; employment-д HT-154,156,158 байх, HEHT байхгүй; insurance-д DT-82¹; zod: богино баримт → алдаа, other-гүй хоосон шаардлага → алдаа.

## Task 3: AI заавар, гаралт
Files: lib/gomdol/prompts.ts, lib/gomdol/ai.ts, tests/gomdol/prompts.test.ts
- `DRAFT_SCHEMA` (json_schema), `draftZ`: `{ ok, reason, docTitle: "ГОМДОЛ"|"ШААРДЛАГА", addressee, subject, facts: string[], legal: {claim, lawRef}[], demands: string[], deadlineDays: int, escalation: {body, note, lawRef}[], missingInfo: string[] }`.
- `WRITE_SYSTEM` дүрэм: зөвхөн хэрэглэгчийн баримт; дутуу бол «[огноо]» мэт; хуулийн нэр/дугаар өгүүлбэрт бичихгүй; ХЭХТ нөхцөл; хөдөлмөрт ХТ;
  escalation зөвхөн хэсгийн текстэд нэрлэгдсэн байгууллага; гэмт хэрэгт буруутгахгүй, заналхийлэхгүй; ok=false нөхцөл.
- `writeTask(input, today)`. `GomdolAi.write({ input, articles, today, signal }) → { draft, usage }`; `anthropicGomdolAi`, `fakeGomdolAi`.
Tests: schema-ийн required = properties; zod хоосон "" → undefined биш (бүх талбар заавал); writeTask-д хэрэглэгчийн текст <person> дотор.

## Task 4: Баталгаажуулалт, захидал
Files: lib/gomdol/verify.ts, lib/gomdol/letter.ts, tests/gomdol/verify.test.ts, tests/gomdol/letter.test.ts
- `verifyDraft(draft, input, articles) → ComplaintResult` (version 1; `legal: {claim, quote, law: VerifiedLawRef}[]`, `escalation: {body, note, law}[]`, `attachments` (evidence-ээс), `missingInfo`, `dropped`).
- `sanitizeNumbers(text, allowed: string)`; `hasArticleNumber(text)`.
- `renderLetter(result, sender: {name, phone, contact}, date: Date) → string`; `citationLead(law, paragraph)` → «Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д».
Tests: буруу quote → хасагдана; claim-д «254 дүгээр зүйл» → хасагдана; input-д байхгүй «750 000» → «[…]»; body текстэд байхгүй → escalation хасагдана; хавсралт таслалаар; letter-т «[Таны овог нэр]» placeholder, огноо «2026 оны 12 дугаар сарын 15».

## Task 5: Хадгалалт
Files: prisma/schema.prisma (model Complaint), prisma/migrations/20261215090000_gomdol/migration.sql, lib/gomdol/store.ts, lib/gomdol/store-memory.ts, lib/gomdol/store-prisma.ts
- `ComplaintRecord { id, tokenHash, type, status, priceMnt, input: ComplaintInput|null, wirePaymentId, wireCheckedAt, paidAt, revisionUsed, attempts, lockedUntil, result, message, error, test, usage, createdAt, updatedAt, doneAt }`.
- `GomdolStore`: create, getById, getByTokenHash, update, updateIf, claim, listUnpaidOlderThan, listDoneOlderThan, listRecent (input/result-гүй).

## Task 6: Үйлчилгээ
Files: lib/gomdol/service.ts, lib/gomdol/deps.ts, tests/gomdol/service.test.ts
- `GomdolDeps { store, laws: { articles(ids) }, ai, wire, now, notify, siteUrl, priceMnt, configured, enabled }`.
- `gomdolOpen(d)`, `createComplaint(d, {input, test?})`, `viewByToken`, `confirmById`, `startPayment` (metadata kind "gomdol"),
  `revise(d, token, input)`, `deleteComplaint`, `adminRetry`, `runJob`, `kick`, `jobsIdle`, `cleanup`, `libraryStatus(d)`.
Tests (memory store + fakeWire + fakeGomdolAi): үүсгэх→төлөх→DONE; ok=false→NEEDS_REVISION→засах→DONE; хоёр дахь засвар 409;
сан дутуу → хаалттай; enabled=false → хаалттай; 24 ц төлөөгүй → EXPIRED, input устна; AI алдаа 3 удаа → FAILED.

## Task 7: API, хуудас, цэс
Files: app/api/gomdol/** , app/gomdol/** , app/services/gomdol/{page,opengraph-image}.tsx, components/gomdol/*, lib/nav.ts, components/home/ServiceDoors.tsx
- Маягт (client): төрлийн чип, хэнд, баримт (тоолуур), шаардлагын чип (төрлөөр), баримт, зөвшөөрөл → POST → token хадгалах → шилжих.
- Гомдлын хуудас (client): явц, төлөх, бичиж байна, NEEDS_REVISION (шалтгаан + засах маягт), DONE (нэр/утас localStorage, захидал, хуулах, хэвлэх, засуулах, устгах, үндэслэл, хаана хандах), FAILED/EXPIRED/DELETED.
- Хэвлэх: `@media print` — зөвхөн захидал.

## Task 8: Админ
Files: app/admin/gomdol/{page,actions,TestForm}.tsx, app/admin/gomdol/test/route.ts, app/admin/page.tsx (холбоос)

## Task 9: Нөхцөл, нууцлал, FAQ
Files: app/terms/page.tsx (10. Гомдол бичих; дараагийн дугаарлалт), app/privacy/page.tsx (7. Гомдол бичих), data/faq.ts («gomdol» ангилал)

## Task 10: Шалгах, гаргах
- tsc, lint, тест, build; локал fake-аар Playwright (маягт → төлөх → гомдол; утас 390, компьютер 1280).
- main руу merge → Railway (хаалттай). Админаас жинхэнэ AI-аар 5+ төрөл туршиж, ишлэл/тоо шалгах.
- Хэрэглэгчид зураг, жишээ гомдол харуулж зөвшөөрөл авах → `GOMDOL_ENABLED=1`.
