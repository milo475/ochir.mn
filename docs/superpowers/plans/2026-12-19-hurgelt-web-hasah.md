# ochirservice.com-оос Хүргэлт, Вэб & AI-г хасах — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ochirservice.com зөвхөн «Хувь хүнд» болно: нүүр = «Танд юу тохиолдов?», хүргэлтийн хуучин линк хүргэлтийн сайт руу 307, вэб & AI-ийн хуудас 404, FAQ/нөхцөл/нууцлал/мета хувь хүнд, админ hub, 12/04-ний туршилтын 7 захиалга устна; AI туслах ба app.ochirservice.com хүргэлтийн сайт руу заана.

**Architecture:** `lib/moved.ts` цэвэр функц → `middleware.ts`. Хүргэлтийн сайтын хаяг нэг тогтмол (`lib/site.ts` `DELIVERY_SITE_URL`). Хуудас, компонент, өгөгдлийг устгаж tsc/build-ээр үлдэгдэл шалгана. ochir-delivery-д `{DELIVERY}` орлуулга (env `OCHIR_DELIVERY_URL`), frontend-ийн `OCHIR_SITE` → хүргэлтийн сайт.

**Tech Stack:** Next.js 14, TypeScript, Prisma/Postgres, vitest (ochir.mn); NestJS + jest, React/Vite (ochir-delivery).

**Spec:** docs/superpowers/specs/2026-12-19-hurgelt-web-hasah-design.md

## Global Constraints
- `DELIVERY_SITE_URL = "https://web-production-d50ea6e0.up.railway.app"` (төгсгөлийн `/`-гүй). Хүргэлтийн шилжүүлэлт **307**, `/services/huvi-hund` → `/` **308**, зөвхөн GET/HEAD.
- Хүргэлтийн замууд: `/services/delivery`, `/services/fleet`, `/services/subscription`, `/pricing`, `/order`, `/order/success`. Query хэвээр дамжина.
- Гэрээ шалгах, Гомдол бичих, «Гэрээ хийсэн», төлбөр, тоолуурын ажиллагааг өөрчлөхгүй (`STAT_PAGES`-ээс `/services/huvi-hund` хасахаас бусад).
- Нөхцөл, нууцлалд зөвхөн шалгасан баримт: өдөр тутмын нөөц гэж бичихгүй; чатын мессеж ochir-delivery-д хадгалагддаг.
- Commit зөвхөн замаар (`git commit -- <paths>`); `docs/superpowers/specs/geree-eval.md`-ийг хэзээ ч commit хийхгүй.
- Build: `export PATH=/tmp/node24bin:$PATH; NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/font-mock.cjs PRISMA_QUERY_ENGINE_LIBRARY=/tmp/fake-engines/libquery_engine.so.node PRISMA_SCHEMA_ENGINE_BINARY=/tmp/fake-engines/schema-engine PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 npx next build`.
- ochir-delivery-г зөвхөн хэрэглэгч deploy хийнэ; Railway `list-variables` ашиглахгүй.

## Review Focus
1. Deploy хүртэл шинэ (жинхэнэ) захиалга орвол устах ёсгүй — migration зөвхөн `createdAt < 2026-12-05` → Task 3-ын тест.
2. `/order?service=subscription&plan=…` гэх мэт query шилжүүлэлтэд алдагдахгүй → Task 1-ийн тест.
3. `/services/delivery/opengraph-image`, `/services/deliveryx` зэрэг төстэй зам шилжихгүй (404) → Task 1-ийн тест.
4. Хуучин `privacy#hurgelt-app`, `privacy#delete`, `terms#geree`, `terms#gomdol` холбоос холбогдох хэсэгтээ буух → Task 5-ын тест.
5. AI туслахын мэдлэгт устсан хуудас (`{SITE}/order`, `{SITE}/services/web|fleet|delivery|subscription`) үлдэхгүй, `{DELIVERY}` бүрэн орлогдоно → Task 6-ын тест.

---

### Task 1: Хуучин замын шилжүүлэлт

**Files:** Create `lib/moved.ts`, `tests/site/moved.test.ts` · Modify `lib/site.ts`, `middleware.ts`

**Interfaces:**
- Produces: `DELIVERY_SITE_URL: string` (`lib/site.ts`); `movedTo(pathname: string, search: string): { url: string; status: 307 | 308 } | null` (`lib/moved.ts`) — хүргэлт: `url = DELIVERY_SITE_URL + pathname + search`; huvi-hund: `url = "/" + search`.

- [ ] **Step 1: Failing test** — `tests/site/moved.test.ts`: 6 хүргэлтийн зам бүр → `{url: D+path, status: 307}`; `movedTo("/order", "?service=subscription&plan=x")` → `D + "/order?service=subscription&plan=x"`; `movedTo("/services/huvi-hund", "?a=1")` → `{url: "/?a=1", status: 308}`; `null`: `/`, `/geree`, `/services/geree`, `/services/web`, `/services/system`, `/services/automation`, `/services/deliveryx`, `/services/delivery/opengraph-image`, `/orders`.
- [ ] **Step 2:** `npx vitest run tests/site/moved.test.ts` → FAIL (module not found).
- [ ] **Step 3:** `lib/moved.ts` (Set-ээр яг таарах), `DELIVERY_SITE_URL`; middleware: canonical host-ын дараа GET/HEAD-д `movedTo` → `NextResponse.redirect(new URL(url, req.url), status)`; `/order`-ийн хуучин багцын (LEGACY_PACKAGE_IDS) хэсгийг хасна.
- [ ] **Step 4:** тест → PASS. **Step 5:** commit.

### Task 2: Нүүр = «Танд юу тохиолдов?», цэс, хөл, sitemap, тоолуурын хуудас

**Files:** Modify `app/page.tsx`, `lib/nav.ts`, `components/Header.tsx`, `components/Footer.tsx`, `app/sitemap.ts`, `lib/stats/stats.ts`, `app/admin/stats/page.tsx` · Delete `app/services/huvi-hund/`, `app/services/layout.tsx`, `components/ServiceGroupNav.tsx` · Test `tests/site/nav.test.ts`, `tests/site/sitemap.test.ts`, `tests/stats/stats.test.ts`

**Interfaces:**
- Produces (`lib/nav.ts`): `mainNav: NavLink[]` = Нүүр `/`, Гэрээ шалгах `/services/geree`, Гомдол бичих `/services/gomdol`, Асуулт `/faq`; `serviceLinks: NavLink[]` = Танд юу тохиолдов? `/`, Гэрээ шалгах, Гомдол бичих; `isActive` хэвээр. `serviceGroups`, `isNavActive`, `groupOf` устна.
- `STAT_PAGES = ["/", "/services/geree", "/geree", "/services/gomdol", "/gomdol", "/margaan"]`.

- [ ] **Step 1: Failing tests** — nav: `mainNav` href-ууд яг дээрх; ямар ч href `/pricing`, `/order`, `/services/(delivery|fleet|subscription|web|system|automation)` биш. sitemap: URL-ууд яг `/`, `/services/geree`, `/services/gomdol`, `/faq`, `/privacy`, `/terms` (SITE_URL-тэй). stats: `isClientKey("view:/services/huvi-hund") === false`.
- [ ] **Step 2:** тестүүд FAIL.
- [ ] **Step 3:** нүүр — huvi-hund хуудасны агуулга (`GEREE_V2` хаалтгүй, `<Hit k="view:/" />`, `dynamic = "force-dynamic"`); Header — хавтгай цэс, «Захиалах» товчгүй; Footer — Үйлчилгээ · Цэс · Холбоо барих; stats админы шошго.
- [ ] **Step 4:** бүх тест PASS. **Step 5:** commit.

### Task 3: Хүргэлт, Вэб & AI-ийн код, зураг устгах; админ hub; туршилтын захиалга

**Files:** Delete `app/services/{delivery,fleet,subscription,web,system,automation}/`, `app/order/`, `app/pricing/`, `app/api/orders/`, `app/admin/StatusSelect.tsx`, `lib/order-schema.ts`, `lib/status.ts`, `data/{addons,coverage,packages,work}.ts`, `public/work/`, ашиглагдахгүй болсон компонентууд (home/, delivery/, fleet/, subscription/, web/, system/, automation/, visuals/, iso/, order/, pricing/, AddonCard, AddonIcon, DeliveryOffer, IsometricCity, PlanCards, PlansSection, ServiceIcon, StartTerms — `grep`-ээр баталсны дараа) · Modify `app/admin/page.tsx`, `app/admin/actions.ts`, `lib/notify.ts`, `data/prices.ts` (зөвхөн `tg`), `prisma/schema.prisma` (Order-т тайлбар) · Create `prisma/migrations/20261219200000_test_orders_delete/migration.sql` · Test `tests/site/migration.test.ts`

- [ ] **Step 1: Failing test** — migration файл яг `DELETE FROM "Order" WHERE "createdAt" < '2026-12-05T00:00:00Z';` (тайлбар мөрөөс бусад), өөр SQL үгүй.
- [ ] **Step 2:** FAIL. **Step 3:** устгах, hub (нэвтрэх + Гэрээ шалгалт · Гомдол · Тоо + Гарах), `notifyText` үлдэнэ.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npx next lint` цэвэр; `grep -rn "data/packages\|data/addons\|order-schema\|lib/status\|/order\b\|/pricing" app components lib data` → зөвхөн зөвшөөрөгдсөн (middleware/moved). **Step 5:** commit.

### Task 4: Асуулт (FAQ)

**Files:** Modify `data/faq.ts`, `app/faq/page.tsx`, `app/faq/opengraph-image.tsx` · Test `tests/site/faq.test.ts`

**Interfaces:** `FaqCategoryId = "general" | "geree" | "gomdol"`.

- [ ] **Step 1: Failing test** — ангилал яг `general, geree, gomdol`; «Хүргэлт, вэб сайтын үйлчилгээ хаана байна?» хариулт `new URL(DELIVERY_SITE_URL).host`-ыг агуулна; ямар ч хариулт `/order`, `/pricing`, «Захиалгын хэсэг» агуулахгүй.
- [ ] **Step 2:** FAIL. **Step 3:** «Ерөнхий» — Ochir гэж юу вэ, аль нь тохирох (3 хаалга + «Аль нь болохоо мэдэхгүй байна»), хүргэлт/вэб хаана, холбоо барих. **Step 4:** PASS. **Step 5:** commit.

### Task 5: Нөхцөл, нууцлал, мета

**Files:** Modify `app/terms/page.tsx`, `app/privacy/page.tsx`, `lib/site.ts` (`SITE_DESCRIPTION`), `app/layout.tsx`, `app/opengraph-image.tsx`, `app/robots.ts` · Test `tests/site/legal.test.ts`

- [ ] **Step 1: Failing test** — файлын текстээр: privacy-д `id="hurgelt-app"`, `id="delete"`, `id="geree"`, `id="gomdol"`, `DELIVERY_SITE_URL` ашигласан; «өдөр бүр» нөөцийн өгүүлбэр, «Хүргэгч», «Газрын зураг» байхгүй; terms-д `id="geree"`, `id="gomdol"`, «Хүргэлтийн нөхцөл», «Карго» байхгүй; `SITE_DESCRIPTION` «хүргэлт», «вэб сайт» агуулахгүй; robots `/order/success`-гүй.
- [ ] **Step 2:** FAIL. **Step 3:** дизайны «Зорилт»-ын дагуу бичнэ (хувь хүний хэсгийн текст хуучнаараа, дугаар, холбоос шинэчлэгдэнэ). **Step 4:** PASS. **Step 5:** commit.

### Task 6: AI туслах ба app.ochirservice.com (repo ochir-delivery, салаа `hurgelt-web-hasah`)

**Files:** Modify `backend/src/assistant/knowledge.ts`, `backend/src/assistant/assistant.service.ts`, `backend/src/assistant/prompt.spec.ts`, `backend/.env.example`, `frontend/src/components/assistant/KnowledgeEditor.jsx`, `frontend/src/lib/site.js`

**Interfaces:** `KnowledgeLinks = { site; app; phone; delivery }`; `resolveKnowledge` `{DELIVERY}`-г орлуулна; `DEFAULT_DELIVERY = 'https://web-production-d50ea6e0.up.railway.app'`, env `OCHIR_DELIVERY_URL`.

- [ ] **Step 1: Failing test** (prompt.spec.ts) — `DEFAULT_KNOWLEDGE` `{SITE}/order`, `{SITE}/services/` (geree, gomdol-оос бусад), `{SITE}/services/huvi-hund` агуулахгүй; `{DELIVERY}/order`, `{DELIVERY}/services/fleet` агуулна; resolve-ийн дараа `{DELIVERY}` үлдэхгүй.
- [ ] **Step 2:** `npx jest src/assistant/prompt.spec.ts` FAIL. **Step 3:** мэдлэг, links, editor, frontend `OCHIR_SITE` → хүргэлтийн сайт. **Step 4:** backend jest + tsc + lint, frontend lint + build. **Step 5:** commit.

## Closing checks
- ochir.mn: `npx vitest run`, `npx tsc --noEmit`, `npx next lint`, build exit 0.
- Локал сервер (`GOMDOL_ENABLED=1 GEREE_DEV_FAKES=1 GEREE_STORE=memory GEREE_AI=fake GEREE_WIRE=fake GEREE_DEV_SEED_LAWS=1 … next start -p 3100`): `curl -sI` — 6 хүргэлтийн зам 307 → `DELIVERY_SITE_URL`+зам, `/services/huvi-hund` 308 → `/`, `/services/web` 404, `/` 200.
- Зураг (desktop, утас): нүүр, утасны цэс, хөл, асуулт, нөхцөл, нууцлал, админ hub, 404.
