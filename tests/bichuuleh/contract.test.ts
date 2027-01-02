import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { schedule } from "@/lib/bichuuleh/contracts/loan";
import { buildContract, context, contractNotes, contractText, hasBlanks } from "@/lib/bichuuleh/build";
import { draftInputError, visibleDraftQuestions } from "@/lib/bichuuleh/input";
import { fromFree } from "@/lib/bichuuleh/legacy";
import { addMonths, dayMn, interestFor, numberWords } from "@/lib/bichuuleh/text";
import { stopsOf, type Details } from "@/lib/bichuuleh/types";
import { contractPdf, type FontStyle } from "@/lib/pdf/document";
import { HEIGHT, MARGIN, layout, type Fonts } from "@/lib/pdf/layout";
import { makePdf } from "@/lib/pdf/make";
import { TrueTypeFont } from "@/lib/pdf/truetype";
import { FULL_ANSWERS, MIN_ANSWERS, SAMPLES, make, parse } from "./fixtures";

const full = make(FULL_ANSWERS);
const min = make(MIN_ANSWERS);
const error = (a: Record<string, string>, s = "") => {
  const r = parse(a, s);
  return r.success ? null : draftInputError(r.error);
};
const DETAILS: Details = {
  place: "Дархан хот",
  date: "2027-01-09",
  a: { name: "Дорж овогтой Батын Болд", rd: "УБ90010112", address: "Баянгол дүүрэг, 5 дугаар хороо", phone: "99112233" },
  b: { name: "Ганбаатарын Сараа", rd: "ХХ88020213", address: "Сүхбаатар дүүрэг", phone: "88112233" },
  extra: { lenderAccount: "Хаан банк 5000000001", borrowerAccount: "Голомт банк 1100000002" },
};

describe("бичвэрийн хэлбэр", () => {
  it("тоог үсгээр", () => {
    expect(numberWords(5_000_000)).toBe("таван сая");
    expect(numberWords(1_250_000)).toBe("нэг сая хоёр зуун тавин мянган");
    expect(numberWords(21_000)).toBe("хорин нэгэн мянган");
    expect(numberWords(101)).toBe("нэг зуун нэгэн");
    expect(numberWords(100_000_000_000)).toBe("нэг зуун тэрбум");
  });
  it("огнооны залгавар, сарын төгсгөл", () => {
    expect(dayMn("2027-03-15")).toBe("2027 оны 3 дугаар сарын 15-ны өдөр");
    expect(dayMn("2027-01-31")).toBe("2027 оны 1 дүгээр сарын 31-ний өдөр");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2027-01-31", 2)).toBe("2027-03-31");
  });
  it("бүтэн бус сарын хүүг хоногоор", () => {
    expect(interestFor(1_000_000, 3, "2027-01-01", "2027-02-01")).toBe(30_000);
    expect(interestFor(1_000_000, 3, "2027-01-01", "2027-02-11")).toBe(40_000);
  });
});

describe("зээлийн гэрээ", () => {
  it("бүх хослолд эвдэрсэн текст, давхар дугаар гарахгүй", () => {
    const pick = (q: ReturnType<typeof visibleDraftQuestions>[number]): string[] => {
      if (q.options) return q.options.filter((o) => !stopsOf(q).some((s) => s.is === o));
      if (q.kind === "date") return [q.id === "handoverDate" ? "2027-01-10" : "2027-04-10", "Хоосон үлдээх"];
      return [q.kind === "money" ? "1000001" : q.kind === "count" ? (q.id === "freeMonths" ? "2" : "7") : String(q.max)];
    };
    let n = 0;
    const walk = (a: Record<string, string>) => {
      const q = visibleDraftQuestions("loan", a).find((x) => a[x.id] === undefined);
      if (q) return pick(q).forEach((v) => walk({ ...a, [q.id]: v }));
      n += 1;
      const parsed = parse(a);
      // Хүүгүй эхлэлтэй хуваарьт хоёр өдөр хэрэгтэй — маягт үүнийг хэлж зогсооно
      if (!parsed.success) return expect(draftInputError(parsed.error)).toContain("Эхний саруудыг хүүгүй");
      const m = buildContract(parsed.data);
      const notes = contractNotes(parsed.data);
      const said = [...notes.explanation, ...notes.cautions.map((x) => x.text)];
      expect(said.join("\n")).not.toMatch(/undefined|null|NaN|\$\{| {2}/);
      expect(new Set(said).size).toBe(said.length);
      const t = contractText(m);
      expect(t).not.toMatch(/undefined|null|NaN|\$\{| {2}/);
      const nos = m.sections.flatMap((s) => s.clauses.map((c) => c.no));
      expect(new Set(nos).size).toBe(nos.length);
      // Байхгүй хавсралтыг заахгүй
      const has2 = m.attachments.length === 2;
      expect(/Хавсралт 2/.test(m.sections.flatMap((s) => s.clauses.map((c) => c.text)).join())).toBe(has2);
      if (/Хавсралт 2/.test(said.join())) expect(has2).toBe(true);
      if (t.includes("1.2-т заасан")) expect(m.sections[0]!.clauses[1]!.key).toBe("interest");
      if (t.includes("3.1-д заасан")) expect(m.sections[2]!.clauses[0]!.key).toBe("term");
    };
    walk({});
    expect(n).toBeGreaterThan(500);
  });

  it("хүүтэй: бичгээр хүү, хэмжээ, алдангийн 50 хувийн дээд хязгаар", () => {
    const t = contractText(buildContract(full));
    expect(t).toContain("5\u00a0000\u00a0000 (таван сая) төгрөг");
    expect(t).toContain("сард 2,5 хувь");
    expect(t).toContain("0,1 хувиар");
    expect(t).toContain("50 хувиас хэтрэхгүй");
    expect(t).toContain("эхлээд үндсэн зээл, дараа нь хүү");
  });

  it("хүүгүй, анзгүй", () => {
    const m = buildContract(min);
    const t = contractText(m);
    expect(t).toContain("хүүгүй");
    expect(t).toContain("анз (торгууль, алданги) тохироогүй");
    expect(t).not.toMatch(/сард/);
    expect(hasBlanks(m)).toBe(true);
  });

  it("хуваарь: үндсэн зээл нийлбэрээрээ таарна, хүү үлдэгдлээс", () => {
    const rows = schedule(context(full));
    expect(rows.map((r) => r.date)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(rows.reduce((s, r) => s + r.principal, 0)).toBe(5_000_000);
    expect(rows.map((r) => r.interest)).toEqual([87_500, 83_333, 41_667]);
  });

  it("алдангийг хүүгээс тооцохгүй (222.6)", () => {
    const text = (a: Record<string, string>) => buildContract(make(a)).sections.flatMap((s) => s.clauses).find((c) => c.key === "penalty")!;
    const p = text(FULL_ANSWERS);
    expect(p.text).toContain("хугацаа хэтэрсэн үндсэн зээлийн дүнгийн 0,1 хувиар");
    expect(p.text).toContain("Хүүгээс алданги тооцохгүй");
    expect(p.law).toContain("222.6");
    expect(contractText(buildContract(full))).toContain("Алдангийн нийт дүн хугацаа хэтэрсэн үндсэн зээлийн дүнгийн 50 хувиас");
    expect(contractNotes(full).explanation.join(" ")).toContain("100\u00a0000 төгрөг хоцорвол хоногт 100 төгрөг");
  });

  it("эхний саруудыг хүүгүй: хуваарь, хязгаар", () => {
    const free = { ...FULL_ANSWERS, months: "4", interestFrom: "Эхний хэдэн сарыг хүүгүй", freeMonths: "2" };
    const i = make(free);
    // 1/10 + 2 сар = 3/10: 1, 2-р төлөлт хүүгүй, 3-рт 21 хоног, 4-рт бүтэн сар
    expect(schedule(context(i)).map((r) => r.interest)).toEqual([0, 0, interestFor(2_500_000, 2.5, "2027-03-10", "2027-03-31"), 31_250]);
    expect(contractText(buildContract(i))).toContain("эхний 2 сард хүү тооцохгүй");
    expect(error({ ...free, freeMonths: "4" })).toContain("богино");
    expect(error({ ...free, handoverDate: "Хоосон үлдээх" })).toContain("өдрөө сонгоорой");
    // Хүүгүй хугацаа төлөлтийн өдөр дуусвал дараагийн сар бүтэн хүүтэй
    expect(schedule(context(make({ ...free, handoverDate: "2027-01-30", firstPay: "2027-02-28", freeMonths: "1" }))).map((r) => r.interest)).toEqual([0, 93_750, 62_500, 31_250]);
    // 31-нд өгсөн мөнгө: хүүгүй сар богино сард дууссан ч илүү хоногийн хүү нэмэгдэхгүй
    expect(interestFor(1_000_000, 3, "2027-01-31", "2027-07-31", 1)).toBe(150_000);
    expect(interestFor(1_000_000, 3, "2027-01-31", "2027-02-27", 1)).toBe(0);
    expect(schedule(context(make({ ...free, handoverDate: "2027-01-31", firstPay: "2027-03-31", freeMonths: "1" })))[0]!.interest).toBe(125_000);
    const once = { ...MIN_ANSWERS, amount: "1000000", handoverDate: "2027-01-01", dueDate: "2027-07-01", interest: "Тийм", regular: "Үгүй", rate: "3", interestFrom: "Эхний хэдэн сарыг хүүгүй", freeMonths: "2", interestPay: "Зээлээ буцааж төлөхдөө хамт", early: "Зөвхөн зээлдүүлэгч зөвшөөрвөл" };
    expect(contractText(buildContract(make(once)))).toContain("хүү 120\u00a0000 төгрөг болох бөгөөд зээл, хүү хоёрын нийлбэр 1\u00a0120\u00a0000 төгрөг");
  });

  it("эрт буцааж авах, ажилгүй болбол хойшлуулах", () => {
    const t = contractText(buildContract(make({ ...MIN_ANSWERS, callback: "Болно, урьдчилж мэдэгдээд", callbackDays: "10" })));
    expect(t).toContain("10 хоногийн дотор");
    const i = make({ ...FULL_ANSWERS, side: "Мөнгө зээлж авч байна", recall: "Ийм нөхцөл оруулахгүй", defer: "Тийм", deferMonths: "2", deferNotice: "7", deferInterest: "Үгүй" });
    const d = contractText(buildContract(i));
    expect(d).toContain("2 сараар хойшлуулах эрхтэй");
    expect(d).toContain("дангаараа ийм нөхцөл байдалд тооцогдохгүй");
    // Зээлдэгчид 284.1-ийн эрсдэлийг үргэлж хэлнэ
    expect(contractNotes(i).cautions.find((x) => x.law === "284.1")!.text).toContain("нөхцөл гэрээнд байхгүй. Харин таны эд хөрөнгийн");
    expect(error({ ...MIN_ANSWERS, callback: "Болно, урьдчилж мэдэгдээд", callbackDays: "1" })).toContain("3–180");
    expect(error({ ...MIN_ANSWERS, handoverDate: "2027-01-31", dueDate: "2027-02-10", callback: "Болно, урьдчилж мэдэгдээд", callbackDays: "10" })).toContain("богино");
    const both = contractText(buildContract(make({ ...FULL_ANSWERS, months: "6", interestFrom: "Эхний хэдэн сарыг хүүгүй", freeMonths: "2", defer: "Тийм", deferMonths: "2", deferNotice: "7", deferInterest: "Тийм" })));
    // Хүүгүй сард таарсан төлөлт хойшилбол хуваарийн «0 хүү» хэвээр үлдэж 1.2-той зөрөхгүй
    expect(both).toContain("Хавсралт 2-т заасан дүнгийн оронд шинэ төлөх өдрүүдээр");
    expect(both).not.toContain("заасан бусад дүн өөрчлөгдөхгүй");
    for (const x of [d, both]) expect(x).toContain("хоцорсон эсэхийг шинэ төлөх өдрөөс");
    // Аль хэдийн хоцорсон төлөлт хойшлохгүй
    for (const x of [d, both]) expect(x).toContain("өмнө төлөх өдөр нь болсон төлөлт хойшлохгүй");
  });

  it("хугацаагүй зээлийг зээлдэгч хэзээ ч төлж болно: гэрээ, хоёр талын тайлбар", () => {
    const base = { ...MIN_ANSWERS, repay: "Хугацаа тогтоохгүй, шаардахад нь" };
    const paid = { ...base, interest: "Тийм", regular: "Үгүй", rate: "1", interestFrom: "Мөнгө авсан өдрөөс", interestPay: "Сар бүр" };
    for (const [a, withInterest] of [[base, false], [paid, true]] as const)
      for (const side of ["Мөнгө зээлж авч байна", "Мөнгө зээлдүүлж байна"]) {
        const i = make({ ...a, side });
        const early = buildContract(i).sections.flatMap((s) => s.clauses).find((c) => c.key === "early")!;
        expect(early.text).toContain("шаардлагыг хүлээлгүй");
        expect(early.text.includes("төлсөн өдрийг хүртэл")).toBe(withInterest);
        expect(contractNotes(i).explanation.join(" ")).toContain("хүссэн үедээ төлж болно");
      }
  });

  it("илүү төлсөн мөнгийг хуваарийн сүүлээс хасна", () => {
    expect(contractText(buildContract(full))).toContain("Ээлжит төлөлтөөс илүү төлсөн мөнгийг");
    expect(contractText(buildContract(min))).not.toContain("Ээлжит төлөлтөөс");
    // Эрт төлөхөд зөвшөөрөл хэрэгтэй бол илүү төлөхөд ч мөн адил: гэрээ, тайлбар, анхааруулга зөрөхгүй
    const consent = (side: string) => make({ ...FULL_ANSWERS, side, early: "Зөвхөн зээлдүүлэгч зөвшөөрвөл" });
    expect(contractText(buildContract(consent("Мөнгө зээлж авч байна")))).toContain("Зээлдүүлэгчийн зөвшөөрснөөр ээлжит төлөлтөөс");
    expect(contractNotes(consent("Мөнгө зээлж авч байна")).cautions.map((x) => x.law)).toContain("222.8");
    for (const side of ["Мөнгө зээлж авч байна", "Мөнгө зээлдүүлж байна"]) expect(contractNotes(consent(side)).explanation.join(" ")).toContain("илүү төлөхөд ч");  });

  it("аль хэдийн өгсөн зээлийг бичгээр баталгаажуулна", () => {
    const i = make({ ...FULL_ANSWERS, handover: "Аль хэдийн өгсөн", handoverDate: "2026-11-15" });
    expect(buildContract(i).sections[1]!.clauses.map((c) => c.key)).toContain("confirmed");
    expect(buildContract(i).sections[1]!.clauses.map((c) => c.key)).toContain("paidBefore");
    // Өнгөрсөн хугацааны хүүг хоёр талд хоёуланд нь анхааруулна
    for (const side of ["Мөнгө зээлж авч байна", "Мөнгө зээлдүүлж байна"])
      expect(contractNotes(make({ ...FULL_ANSWERS, side, handover: "Аль хэдийн өгсөн", handoverDate: "2026-11-15" })).cautions.some((c) => c.law === "282.3" && c.text.includes("өмнөх хугацааны хүү"))).toBe(true);
    const monthly = make({ ...MIN_ANSWERS, handover: "Аль хэдийн өгсөн", handoverDate: "2026-11-15", repay: "Хугацаа тогтоохгүй, шаардахад нь", interest: "Тийм", regular: "Үгүй", rate: "1", interestFrom: "Мөнгө авсан өдрөөс", interestPay: "Сар бүр" });
    expect(contractText(buildContract(monthly))).toContain("хүүг сар бүрийн 15-ны өдөр төлнө. Сүүлийн");
  });

  it("гол үүрэг тайлбарт үргэлж бий: дүн, хугацаа, хүү, алданги", () => {
    const t = contractNotes(full).explanation.join(" ").replace(/\u00a0/g, " ");
    for (const x of ["5 000 000", "3 удаа", "2027 оны 1 дүгээр сарын 31-ний", "5 212 500", "2,5 хувийн", "0,1 хувийн", "30 хоногоос"]) expect(t).toContain(x);
  });

});

describe("хариулт шалгах", () => {
  it("хуулийн хязгаар, утгагүй хариуг зогсооно", () => {
    expect(error({ ...FULL_ANSWERS, penaltyRate: "0,6" })).toContain("0,01–0,5");
    expect(error({ ...FULL_ANSWERS, regular: "Тийм" })).toContain("тохирохгүй");
    expect(error({ ...FULL_ANSWERS, firstPay: "2027-01-10" })).toContain("хойш");
    expect(error({ ...FULL_ANSWERS, amount: "Хоосон үлдээх" })).toContain("төгрөгөөр");
    expect(error({ ...FULL_ANSWERS, handoverDate: "2027-02-30" })).toContain("Огноо");
    expect(error({ ...FULL_ANSWERS, amount: "" })).toContain("хариулаад");
  });
  it("далд асуултын хуучин хариуг хаяна", () => {
    const i = make({ ...FULL_ANSWERS, interest: "Үгүй" });
    expect(i.answers).not.toHaveProperty("rate");
    expect(i.answers).not.toHaveProperty("regular");
    expect(i.answers).not.toHaveProperty("early");
  });
  it("регистр, утас, и-мэйлийг серверт хүлээж авахгүй, мөнгөн дүнг зөвшөөрнө", () => {
    for (const s of ["Болд УБ90010112", "утас 9911-2233", "утас 99112233", "a@b.mn"]) expect(error(FULL_ANSWERS, s)).toContain("гүйгээр бичээрэй");
    for (const s of ["засварт 80000000 төгрөг", "2 сая төгрөгийг эхэлж өгнө"]) expect(error(FULL_ANSWERS, s)).toBeNull();
  });
});

describe("дэлгэц, PDF ижил", () => {
  const load = async (s: FontStyle) => new Uint8Array(readFileSync(`public/fonts/liberation-serif-2.1.5/LiberationSerif-${{ regular: "Regular", bold: "Bold", italic: "Italic" }[s]}.ttf`));
  const squash = (t: string) => t.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
  const OWN = "Зээлдэгч зээлийн мөнгийг зөвхөн автомашин засварлуулахад зарцуулна.";
  it("ижил текст, хавсралт шинэ хуудаснаас, захаас хэтрэхгүй", async () => {
    const fonts: Fonts = {};
    for (const s of ["regular", "bold", "italic"] as const) fonts[s] = new TrueTypeFont(await load(s));
    const files: Record<string, string> = { loan: "Zeeliin-geree", rental: "Oron-suuts-hulsluh-geree", vehicle: "Avtomashin-hudaldah-hudaldan-avah-geree", work: "Ajil-guitsetgeh-geree" };
    const added = (["rental", "vehicle", "work"] as const).map((t) => make(SAMPLES[t], OWN, t));
    for (const i of [make(FULL_ANSWERS, OWN), make(MIN_ANSWERS, OWN), make({ ...FULL_ANSWERS, months: "60" }, OWN), ...added]) {
      const m = buildContract(i, null, DETAILS);
      const doc = contractPdf(m, "2027.01.09");
      expect(doc.fileName).toBe(`${files[i.type]}-2027-01-09.pdf`);
      const pages = layout(doc.blocks, fonts);
      const texts = pages.flatMap((p) => p.texts);
      const caption = /гарынүсэг/g;
      const sort = (t: string) => [...t].sort().join("");
      expect(sort(squash(texts.map((t) => t.text).join("")).replace(caption, ""))).toBe(sort(squash(renderToStaticMarkup(createElement(ContractDocument, { m }))).replace(caption, "")));
      for (const p of pages) {
        expect(p.texts.length).toBeGreaterThan(0);
        for (const t of p.texts) expect(t.y).toBeLessThanOrEqual(MARGIN.top + HEIGHT + 0.01);
      }
      // Гарын үсэгтэй хуудсанд гэрээний заалт хамт
      const signed = pages.find((p) => p.texts.some((t) => t.text === `${m.signatures[0]!.role.toUpperCase()}:`))!;
      expect(signed.texts.some((t) => new RegExp(`^${m.sections.length}\\.\\d\\.$`).test(t.text))).toBe(true);
      for (const a of m.attachments) {
        const page = pages.find((p) => p.texts[0]!.text === `Хавсралт ${a.no}`);
        expect(page).toBeDefined();
      }
    }
    const made = await makePdf(contractPdf(buildContract(make(FULL_ANSWERS, OWN), null, DETAILS), "2027.01.09"), load);
    expect(made.missing).toEqual([]);
    if (process.env.PDF_OUT) (await import("node:fs")).writeFileSync(process.env.PDF_OUT, made.bytes);
  });
  it("хүний өөрийн нөхцөл «Бусад зүйл»-ийн өмнө, тусдаа бүлэгт, үгчлэн", () => {
    const m = buildContract(make(FULL_ANSWERS, `- ${OWN}\nби данс солигдвол танд хэлнэ`), null, DETAILS);
    expect(m.sections.map((s) => s.heading).slice(-2)).toEqual(["Нэмэлт нөхцөл", "Бусад зүйл"]);
    expect(m.sections.at(-2)!.clauses).toMatchObject([
      { no: "6.1", key: "own1", text: OWN, ai: null },
      { no: "6.2", key: "own2", text: "Зээлдүүлэгч данс солигдвол Зээлдэгчид хэлнэ." },
    ]);
    expect(hasBlanks(m)).toBe(false);
  });
  it("хуучин, AI-ийн найруулсан нэмэлт нөхцөлтэй гэрээ хэвээрээ гарна", () => {
    const m = buildContract(make(FULL_ANSWERS, OWN), { version: 1, clauses: [{ id: "C1", text: "Зээлдэгч мөнгийг зөвхөн засварт зарцуулна.", basis: OWN }] }, DETAILS);
    expect(m.sections.at(-2)!.clauses).toEqual([{ no: "6.1", key: "C1", text: "Зээлдэгч мөнгийг зөвхөн засварт зарцуулна.", law: [], ai: "C1" }]);
    expect(fromFree(make(FULL_ANSWERS))).toEqual(make(FULL_ANSWERS));
  });
});
