import { describe, expect, it } from "vitest";
import { buildContract, contractText, context, hasBlanks } from "@/lib/bichuuleh/build";
import { isPaper } from "@/lib/bichuuleh/catalog";
import { draftInputError, draftInputZ, normalizeDraftAnswer, visibleDraftQuestions } from "@/lib/bichuuleh/input";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { stopsOf } from "@/lib/bichuuleh/types";
import { lint, uncited } from "./lint";
import { casesOf, cover, fullDetails, reachable, samples } from "./walk";

/** Нэг гэрээ, бичиг: санамсаргүй хэдэн зуун бөглөлтөд бичвэр эвдрэхгүй, эшлэл бүр тулгагдсан. Нэг төрлийг: `vitest run tests/bichuuleh/every -t "sale:"`, нэхэмжлэлийн нэг төрлийг: `-t "claim/lent:"` */
const CASES = CONTRACTS.flatMap((d) => casesOf(d).map((c) => [c.name, d, c] as const));
/** Төрөл бүрийг хэдэн зуун янзаар бөглөдөг тул файлуудад хувааж зэрэг ажиллуулна (every-*.test.ts) */
export const PARTS = 6;
export const every = (part: number): void => describe.each(CASES.filter((_, i) => i % PARTS === part))("%s:", (_, def, { uses, start }) => {
  const type = def.type;
  const questions = reachable(def, start);
  const list = [...samples(def, start.about ? 120 : 300, 7, start), ...cover(def, 3, 7, start)];

  it("бичвэр эвдрэхгүй, эшлэл бүр бүртгэлтэй", () => {
    const bad = new Map<string, number>();
    for (const i of list) for (const x of [...lint(def, i), ...uncited(def, i, uses).map((r) => `cited.json-д алга: ${r}`)]) bad.set(x, (bad.get(x) ?? 0) + 1);
    expect([...bad].slice(0, 25).map(([x, n]) => `${n}× ${x}`)).toEqual([]);
  });

  it("асуулт бүр ойлгомжтой, сонголт бүр туршигдсан", () => {
    expect(new Set(def.questions.map((q) => q.id)).size).toBe(def.questions.length);
    const seen = new Map<string, Set<string>>();
    for (const i of list) for (const [k, v] of Object.entries(i.answers)) for (const x of v.split(" | ")) (seen.get(k) ?? seen.set(k, new Set()).get(k)!).add(x);
    // Маягт, серверийн шалгалт тэднийг хүлээж авна
    expect(list.filter((i) => !draftInputZ.safeParse(i).success)).toEqual([]);
    // Хариултаас хамаарч үг нь өөрчлөгддөг асуулт (`ask`) ч бас
    for (const i of list) for (const q of visibleDraftQuestions(type, i.answers)) expect(q.label, q.id).toMatch(/[?:.»]$/);
    for (const q of questions) {
      expect(q.label, q.id).toMatch(/[?:.»]$/);
      expect(q.short.length, q.id).toBeLessThanOrEqual(40);
      for (const s of q.showIf ?? []) {
        const from = def.questions.findIndex((x) => x.id === s.id);
        expect(from, `${q.id} ← ${s.id}`).toBeGreaterThanOrEqual(0);
        expect(from, `${q.id} нь ${s.id}-аас хойно байх ёстой`).toBeLessThan(def.questions.indexOf(q));
        for (const o of s.is) expect(def.questions[from]!.options, `${q.id} ← ${s.id}`).toContain(o);
      }
      if (q.kind === "money" || q.kind === "count" || q.kind === "percent") expect(normalizeDraftAnswer(q, q.example ?? ""), `${q.id}: жишээ «${q.example}»`).not.toBeNull();
      for (const o of q.options ?? []) if (start[q.id] === undefined && !stopsOf(q).some((s) => s.is === o)) expect([...(seen.get(q.id) ?? [])], `${q.id}: «${o}» нэг ч удаа туршигдаагүй`).toContain(o);
    }
  });

  it("зогсоох хариултад шалтгаан, дараагийн алхам бий", () => {
    for (const q of questions)
      for (const stop of stopsOf(q)) {
        const i = list.find((x) => visibleDraftQuestions(type, x.answers).some((v) => v.id === q.id))!;
        const r = draftInputZ.safeParse({ ...i, answers: { ...i.answers, [q.id]: stop.is } });
        expect(r.success, q.id).toBe(false);
        expect(draftInputError(r.error!)).toContain(stop.message);
        expect(stop.message.length).toBeGreaterThan(40);
        expect(q.options, q.id).toContain(stop.is);
      }
  });

  it("хувийн мэдээллээ бүрэн бөглөхөд зураас бараг үлдэхгүй, бөглөсөн үг бүр бичигт орно", () => {
    for (const i of list.slice(0, 60)) {
      const fields = def.privateFields(i.answers);
      expect(new Set(fields.map((f) => f.key)).size).toBe(fields.length);
      const details = fullDetails(def, i.answers);
      details.extra = Object.fromEntries(fields.map((f, n) => [f.key, f.multiline ? `Эхний-${n}\nДараах-${n}` : `Утга-${n}`]));
      const t = contractText(buildContract(i, null, details));
      for (const v of Object.values(details.extra).flatMap((x) => x.split("\n"))) expect(t, `«${v}» (${fields[Number(v.split("-")[1])]?.key}) бичигт алга`).toContain(v);
    }
    expect(hasBlanks(buildContract(list[0]!))).toBe(true);
  });

  it("хүний өөрийн үг алга болохгүй", () => {
    for (const i of list.filter((x) => x.situation).slice(0, 40)) {
      const t = contractText(buildContract(i)).replace(/\s+/g, " ");
      expect(t).toContain(i.situation.includes("махыг хөлдөөгчид") ? "махыг хөлдөөгчид хадгална" : "түлхүүрээ гарын үсэг зурсан өдөр өгнө");
    }
  });

  it("гэрээ бол талуудаа асууна, бичиг бол хаягтай эсвэл нэг хүнийх", () => {
    if (isPaper(type)) expect(def.form).toMatch(/letter|deed/);
    else {
      expect(def.questions[0]!.id).toBe("side");
      for (const b of [def.basis, ...list.map((i) => def.basisOf?.(context(i)) ?? def.basis)]) expect(b).toMatch(/(?:зүйл|зүйлүүд|хууль|хуул)(?:ийг|ыг|иудыг)$/u);
    }
  });
});
