import { describe, expect, it } from "vitest";
import { buildContract, context, contractNotes, contractText, hasBlanks } from "@/lib/bichuuleh/build";
import { payLater } from "@/lib/bichuuleh/contracts/vehicle";
import { firstRent, nextPayDay } from "@/lib/bichuuleh/contracts/rental";
import { draftInputError, visibleDraftQuestions } from "@/lib/bichuuleh/input";
import { draftTask, reviewTask } from "@/lib/bichuuleh/prompts";
import { CONTRACTS, contractDef } from "@/lib/bichuuleh/registry";
import type { DraftType } from "@/lib/bichuuleh/types";
import { RENTAL_ANSWERS, SAMPLES, VEHICLE_ANSWERS, WORK_ANSWERS, make, parse } from "./fixtures";

const NEW: DraftType[] = ["rental", "vehicle", "work"];
const BLANK = "Хоосон үлдээх";
const plain = (s: string) => s.replace(/\u00a0/g, " ");
const text = (t: DraftType, a: Record<string, string>) => plain(contractText(buildContract(make(a, "", t))));
const said = (t: DraftType, a: Record<string, string>) => {
  const n = contractNotes(make(a, "", t));
  return plain([...n.explanation, ...n.cautions.map((x) => x.text)].join("\n"));
};
const error = (t: DraftType, a: Record<string, string>) => {
  const r = parse(a, "", t);
  return r.success ? null : draftInputError(r.error);
};

describe("бүх төрлийн гэрээ", () => {
  it.each(NEW)("%s: бүх хослолд текст эвдрэхгүй, хавсралт, эшлэл, анхааруулга таарна", (type) => {
    const def = contractDef(type);
    const allowed = new Set([...def.articles, "IH-42"]);
    const seen = new Set<string>();
    let n = 0;
    const walk = (a: Record<string, string>) => {
      const q = visibleDraftQuestions(type, a).find((x) => a[x.id] === undefined);
      if (q) {
        const values = q.options ? q.options.filter((o) => o !== q.stop?.is) : q.id === "months" ? ["12", "2"] : [SAMPLES[type][q.id] ?? (q.kind === "money" ? "1000000" : q.kind === "date" ? "2027-03-10" : String(q.min)), ...(q.blankAllowed && !["end", "handover"].includes(q.id) ? [BLANK] : [])];
        return values.forEach((v) => walk({ ...a, [q.id]: v }));
      }
      n += 1;
      const i = make(a, "", type);
      const m = buildContract(i);
      const notes = contractNotes(i);
      const lines = [...notes.explanation, ...notes.cautions.map((x) => x.text)];
      const all = [contractText(m).replace(/\t|_+/g, " x "), ...lines, ...def.beforeSigning(context(i))].join("\n").replace(/ x {2}| {2}x | x /g, " x ");
      if (/undefined|null|NaN|\$\{|[^x ] {2}[^x ]|\.\.| [.,]|төгрөг ийн|: \./.test(all.replace(/ x /g, "x"))) throw new Error(all);
      expect(new Set(lines).size).toBe(lines.length);
      for (const l of lines) expect(l).toMatch(/[.!?]$/);
      const clauses = m.sections.flatMap((s) => s.clauses);
      expect(new Set(clauses.map((c) => c.no)).size).toBe(clauses.length);
      expect(new Set(clauses.map((c) => c.key)).size).toBe(clauses.length);
      for (const c of clauses) for (const l of c.law) seen.add(l);
      for (const x of notes.cautions) {
        if (!x.law) continue;
        expect(def.noteLaws).toContain(x.law);
        seen.add(x.law);
      }
      for (const x of all.matchAll(/Хавсралт (\d)/g)) expect(Number(x[1])).toBeLessThanOrEqual(m.attachments.length);
      expect(m.sections.at(-1)!.heading).toBe("Бусад зүйл");
    };
    walk({});
    expect(n).toBeGreaterThan(200);
    for (const l of seen) expect(allowed).toContain(`IH-${l.split(".")[0]}`);
    // Анхааруулгад гарахгүй эшлэл жагсаалтад үлдэхгүй
    for (const l of def.noteLaws) expect(seen).toContain(l);
  }, 60_000);

  it("AI-д тухайн гэрээний код бичдэг зүйлсийг хэлнэ; нэр төрлүүд давхцахгүй", () => {
    expect(new Set(CONTRACTS.map((d) => d.title)).size).toBe(CONTRACTS.length);
    for (const d of CONTRACTS) {
      const i = make(SAMPLES[d.type], "Нэг зүйл тохирсон.", d.type);
      expect(draftTask(i, "2027-01-01")).toContain(`<coded>\n${d.coded}`);
      expect(reviewTask(i, { clauses: [], unused: [], questions: [], cautions: [], explanation: [] })).toContain(`<coded>\n${d.coded}`);
    }
  });

  it("зогсоох хариултад шалтгаан, дараагийн алхам бий", () => {
    for (const d of CONTRACTS) for (const q of d.questions) if (q.stop) expect(error(d.type, { ...SAMPLES[d.type], [q.id]: q.stop.is })).toContain(q.stop.message);
  });

  it("хувийн мэдээлэл зөвхөн гэрээнд, жагсаалт мөр мөрөөр", () => {
    const extra = { address: "Баянзүрх", jobs: "Хана будах\n\n Шал наах ", name: "Засвар", stage: "Шал", contractorAccount: "Хаан 1" };
    const m = buildContract(make(WORK_ANSWERS, "", "work"), [], { place: "Х", date: "2027-01-01", a: { name: "А", rd: "1", address: "x", phone: "1" }, b: { name: "Б", rd: "2", address: "y", phone: "2" }, extra });
    expect(m.attachments[0]!.items).toEqual(["Хана будах", "Шал наах"]);
    expect(hasBlanks(m)).toBe(false);
  });
});

describe("байр хөлслөх", () => {
  it("тогтсон өдрөөр: эхний бүтэн бус хөлс, дуусах өдөр", () => {
    expect(nextPayDay("2027-01-15", 10)).toBe("2027-02-10");
    expect(nextPayDay("2027-01-15", 16)).toBe("2027-01-16");
    expect(nextPayDay("2027-01-15", 15)).toBe("2027-02-15");
    // 1/15 → 2/10: 26 хоног × 40 000
    expect(firstRent(context(make(RENTAL_ANSWERS, "", "rental")))).toBe(1_040_000);
    // Яг нэг сар бол 31 хоног байсан ч бүтэн хөлс
    expect(firstRent(context(make({ ...RENTAL_ANSWERS, payDay: "15" }, "", "rental")))).toBe(1_200_000);
    const t = said("rental", RENTAL_ANSWERS);
    for (const x of ["эхний хөлс 1 040 000 төгрөг, барьцаа мөнгө 1 200 000 төгрөг, нийт 2 240 000", "2027 оны 2 дугаар сарын 10-ны", "2028 оны 1 дүгээр сарын 15-ны"]) expect(t).toContain(x);
  });
  it("төлөх өдөр нь хүлээн авсан өдөртэй таарвал 2 дугаар сард ч бүтэн хөлс, илүү төлөлт зарлахгүй", () => {
    const a = { ...RENTAL_ANSWERS, start: "2027-02-15", payDay: "15" };
    expect(firstRent(context(make(a, "", "rental")))).toBe(1_200_000);
    expect(said("rental", a)).not.toContain("бүтэн сарынх биш");
    expect(said("rental", { ...a, months: "1", leave: "Үгүй" })).not.toContain("Дараагийн төлөлтийг");
  });
  it("нэг өрөө бол зардлыг хувааж, богино гэрээнд боломжгүй хугацаа бичихгүй", () => {
    expect(text("rental", { ...RENTAL_ANSWERS, part: "Нэг өрөө" })).toContain("зөвхөн өөрт ногдох хэсгийг төлнө");
    expect(text("rental", RENTAL_ANSWERS)).not.toContain("өөрт ногдох хэсгийг");
    const one = text("rental", { ...RENTAL_ANSWERS, months: "1", leave: "Үгүй" });
    for (const x of ["нэг сарын өмнө", "хоёр сарын өмнө"]) expect(one).not.toContain(x);
  });
  it("3 сар тутам: гэрээ богино бол зөвхөн үлдсэн сар", () => {
    const q = { ...RENTAL_ANSWERS, pay: "3 сар тутам" };
    expect(firstRent(context(make({ ...q, months: "2", leave: "Үгүй" }, "", "rental")))).toBe(2_400_000);
    expect(firstRent(context(make(q, "", "rental")))).toBe(3_600_000);
    expect(text("rental", { ...q, months: "2", leave: "Үгүй" })).toContain("бүх хугацааны хөлсийг байр хүлээн авах өдөр нэг дор");
    expect(said("rental", { ...q, months: "2", leave: "Үгүй" })).not.toContain("3 сар тутам");
  });
  it("тавилгатай сууцанд хөлслүүлэгч гурван сарын өмнө мэдэгдэнэ (294.4)", () => {
    const open = { ...RENTAL_ANSWERS, term: "Хугацаа тогтоохгүй", openLeave: "30", openEnd: "30" };
    expect(text("rental", open)).toContain("гурван сарын өмнө Хөлслөгчид бичгээр");
    expect(text("rental", open)).not.toContain("мэдэгдэх хугацаа хамаарахгүй");
    expect(text("rental", { ...open, furniture: "Үгүй" })).toContain("30 хоногийн өмнө Хөлслөгчид бичгээр");
  });
  it("хуулийн цуцлах эрхийг хасахгүй (300.1.2)", () => {
    expect(text("rental", { ...RENTAL_ANSWERS, leave: "Үгүй" })).toContain("хуульд заасан үндэслэлээр хугацаанаас нь өмнө цуцалж болно");
    expect(error("rental", { ...RENTAL_ANSWERS, months: "1", leaveDays: "30" })).toContain("богино");
  });
});

describe("машин худалдах", () => {
  it("үлдэгдлийн хуваарь нийлбэрээрээ таарна, хүүгүй гэдгийг бичнэ (263.2)", () => {
    const rows = payLater(context(make(VEHICLE_ANSWERS, "", "vehicle")));
    expect(rows.reduce((s, r) => s + r.amount, 0)).toBe(15_000_000);
    expect(rows[1]!.date).toBe("2027-03-28");
    const t = text("vehicle", VEHICLE_ANSWERS);
    for (const x of ["Үлдэгдэлд хүү тооцохгүй", "үнийг бүрэн төлснөөр Худалдан авагчид шилжинэ", "72 цагийн дотор"]) expect(t).toContain(x);
  });
  it("өмчлөх эрх хожуу шилжвэл хуулийн 6 сарыг шилжсэнээс нь тоолно (254.6)", () => {
    const a = { ...VEHICLE_ANSWERS, after: "Тусгайлан тохирохгүй, хуулиараа" };
    expect(text("vehicle", a)).toContain("өмчлөх эрх Худалдан авагчид шилжсэнээс хойш зургаан сар");
    expect(text("vehicle", { ...a, title: "Машин хүлээлгэж өгөх өдөр" })).toContain("хүлээн авснаас хойш зургаан сар");
  });
  it("буцаах заалт дэнчингийн заалттай зөрчилдөхгүй (233.3)", () => {
    const a = { ...VEHICLE_ANSWERS, pay: "Урьдчилгаа өгөөд, үлдсэнийг машин авах өдрөө", advance: "2 000 000" };
    expect(text("vehicle", { ...a, forfeit: "Тийм" })).toContain("татгалзсан бол дэнчин Худалдагчид үлдэнэ");
    expect(text("vehicle", { ...a, forfeit: "Үгүй" })).not.toContain("дэнчин");
  });
  it("«Байгаа байдлаар» гэсэн ч нуусан эвдрэлийг худалдагч хариуцна (257.1)", () => {
    const t = text("vehicle", { ...VEHICLE_ANSWERS, after: "Одоо байгаа байдлаар нь зарна, дараа нь хариуцахгүй" });
    expect(t).toContain("нуусан эвдрэл, доголдолд хамаарахгүй");
  });
  it("дүн, өдрийн зөрүүг зогсооно", () => {
    expect(error("vehicle", { ...VEHICLE_ANSWERS, down: "25 000 000" })).toContain("бага");
    expect(error("vehicle", { ...VEHICLE_ANSWERS, firstPay: "2027-01-15" })).toContain("хойш");
    expect(error("vehicle", { ...VEHICLE_ANSWERS, pay: "Урьдчилгаа өгөөд, үлдсэнийг машин авах өдрөө", advance: "30 000 000", forfeit: "Тийм" })).toContain("бага");
  });
});

describe("ажил гүйцэтгэх", () => {
  it("хэсэгчилсэн төлбөр нийлбэрээрээ таарна", () => {
    const t = text("work", WORK_ANSWERS);
    for (const x of ["1 000 000 (нэг сая)", "500 000 (таван зуун мянган)", "1 500 000 (нэг сая таван зуун мянган)"]) expect(t).toContain(x);
    expect(error("work", { ...WORK_ANSWERS, middle: "2 000 000" })).toContain("бага");
    expect(error("work", { ...WORK_ANSWERS, end: "2027-01-01" })).toContain("хойш");
  });
  it("баталгаа хуулийн хугацааг богиносгохгүй; доголдол засагдтал зохих дүнг барина", () => {
    const t = text("work", WORK_ANSWERS);
    for (const x of ["шаардлага гаргах эрхийг хязгаарлахгүй", "засах зардалтай тэнцэх дүнг", "хэсгийн ажлыг мөн энэ журмаар"]) expect(t).toContain(x);
  });
  it("баталгаагүй бол хуулийн хугацаа, барилгад гурван жил (349.1)", () => {
    const a = { ...WORK_ANSWERS, warranty: "Үгүй" };
    expect(text("work", a)).toContain("гурван жилийн");
    expect(text("work", { ...a, kind: "Бусад ажил" })).not.toContain("гурван жилийн");
  });
});
