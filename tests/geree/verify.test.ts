import { describe, expect, it } from "vitest";
import { LAW_WORDS, normalizeForMatch, segmentTranscript, verifyLawRefs, verifyReport } from "@/lib/geree/verify";
import type { LawArticleData, RawFinding, RawMissing, RawReport, Segment } from "@/lib/geree/types";

const IH232: LawArticleData = {
  id: "IH-232",
  lawCode: "IH",
  number: "232",
  title: "Анз",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
  paragraphs: [
    {
      num: "232.1",
      text: "Хүлээсэн үүргээ гүйцэтгээгүй буюу зохих ёсоор гүйцэтгээгүй тал хууль болон гэрээнд зааснаар нөгөө талдаа төлөх ёстой мөнгөн төлбөрийг анз гэнэ.",
      notes: [],
    },
    {
      num: "232.4",
      text: "Анз нь торгууль, алданги гэсэн төрөлтэй байна. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй.",
      notes: [],
    },
  ],
  text: "",
};

const SEGMENTS: Segment[] = [
  { id: "S1", page: 1, text: "1. Түрээслүүлэгч нь Баянзүрх дүүргийн 26-р хорооны 12-р байрны 45 тоот орон сууцыг түрээслүүлнэ." },
  {
    id: "S2",
    page: 1,
    text: "2. Түрээслэгч төлбөрөө хугацаанд нь төлөөгүй бол хоног тутамд төлбөрийн 2 хувиар алданги төлнө. Алдангийн нийт хэмжээ хязгааргүй.",
  },
  { id: "S3", page: 2, text: "3. Барьцааны мөнгө 500000 төгрөг бөгөөд \"гэрээ дуусахад\" буцааж өгнө." },
];

function finding(p: Partial<RawFinding> & { quotes: RawFinding["quotes"] }): RawFinding {
  return {
    id: p.id ?? "F1",
    title: p.title ?? "Алданги хэт өндөр",
    severity: p.severity ?? "high",
    quotes: p.quotes,
    explanation: p.explanation ?? "Хоног тутмын алданги их байна.",
    lawRefs: p.lawRefs ?? [],
    recommendation: p.recommendation ?? "Алдангийг багасгахыг санал болгоно уу.",
    suggestedText: p.suggestedText,
  };
}

function report(findings: RawFinding[], missing: RawMissing[] = []): RawReport {
  return { findings, missing, questions: ["Барьцааг хэзээ буцаах вэ?"], notChecked: [], isContract: true };
}

describe("normalizeForMatch", () => {
  it("мөр шилжилт, олон зай, том жижиг үсэг", () => {
    expect(normalizeForMatch("Хоног  тутамд\nТӨЛБӨРИЙН")).toBe("хоног тутамд төлбөрийн");
  });
  it("хашилт, зөөлөн зураас, тэг өргөнтэй тэмдэгт", () => {
    expect(normalizeForMatch("«гэрээ дуу­сахад»​")).toBe(normalizeForMatch('"гэрээ дуусахад"'));
  });
  it("латин ижил төстэй үсэг кирилл болно", () => {
    expect(normalizeForMatch("т\u006fлг\u006fй")).toBe(normalizeForMatch("толгой"));
    expect(normalizeForMatch("Typ")).toBe(normalizeForMatch("Тур"));
  });
});

describe("verifyReport — гэрээний ишлэл", () => {
  it("мөр шилжилт, зай өөр ч жинхэнэ ишлэл үлдэнэ", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S2", text: "хоног тутамд\n  төлбөрийн 2 хувиар алданги төлнө" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]!.quotes[0]!.page).toBe(1);
  });

  it("«» ба \"\", зөөлөн зураастай ишлэл үлдэнэ", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S3", text: "бөгөөд «гэрээ дуу\u00adсахад» буцааж өгнө" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(1);
  });

  it("кирилл өгүүлбэр дэх латин o/e үсэгтэй ишлэл үлдэнэ", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S2", text: "\u0041лд\u0061нгийн нийт хэмжээ хязгааргүй" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(1);
  });

  it("гэрээнд байхгүй ишлэл хасагдаж, ишлэлгүй эрсдэл тайланд орохгүй", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S2", text: "хоног тутамд төлбөрийн 5 хувиар алданги төлнө" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(0);
    expect(r.dropped.findings).toBe(1);
    expect(r.dropped.quotes).toBe(1);
  });

  it("12 тэмдэгтээс богино ишлэл хасагдана", () => {
    const r = verifyReport(report([finding({ quotes: [{ segmentId: "S2", text: "2 хувиар" }] })]), SEGMENTS, []);
    expect(r.findings).toHaveLength(0);
  });

  it("үгийн дундуур тасалсан ишлэл хасагдана", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S2", text: "өөгүй бол хоног тутамд төлбөрийн" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(0);
  });

  it("буруу хэсгийн id-тай ч гэрээнд байгаа ишлэл — зөв хуудсаар үлдэнэ", () => {
    const r = verifyReport(
      report([finding({ quotes: [{ segmentId: "S1", text: "Барьцааны мөнгө 500000 төгрөг" }] })]),
      SEGMENTS,
      [],
    );
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]!.quotes[0]).toMatchObject({ segmentId: "S3", page: 2 });
  });
});

describe("verifyReport — хуулийн лавлагаа", () => {
  const q = [{ segmentId: "S2", text: "Алдангийн нийт хэмжээ хязгааргүй" }];

  it("өгөгдөөгүй зүйл рүү заасан лавлагаа хасагдаж, үндэслэл «Зөвлөмж» болно", () => {
    const r = verifyReport(report([finding({ quotes: q, lawRefs: [{ articleId: "IH-999" }] })]), SEGMENTS, [IH232]);
    expect(r.findings[0]!.basis).toBe("advice");
    expect(r.findings[0]!.law).toHaveLength(0);
    expect(r.dropped.lawRefs).toBe(1);
  });

  it("зөв хэсэг + тэр хэсгийн ишлэл → албан ёсны текстээр үлдэнэ", () => {
    const r = verifyReport(
      report([finding({ quotes: q, lawRefs: [{ articleId: "IH-232", paragraph: "232.4", quote: "50 хувиас хэтэрч болохгүй" }] })]),
      SEGMENTS,
      [IH232],
    );
    const f = r.findings[0]!;
    expect(f.basis).toBe("law");
    expect(f.law[0]).toMatchObject({ articleId: "IH-232", articleNumber: "232", articleTitle: "Анз", lawTitle: "Иргэний хууль" });
    expect(f.law[0]!.paragraphs).toEqual([IH232.paragraphs[1]]);
  });

  it("ишлэл нь өөр хэсгээс бол (232.1 гэж) лавлагаа хасагдана", () => {
    const r = verifyReport(
      report([finding({ quotes: q, lawRefs: [{ articleId: "IH-232", paragraph: "232.1", quote: "50 хувиас хэтэрч болохгүй" }] })]),
      SEGMENTS,
      [IH232],
    );
    expect(r.findings[0]!.basis).toBe("advice");
    expect(r.dropped.lawRefs).toBe(1);
  });

  it("байхгүй хэсгийн дугаар (232.9) хасагдана", () => {
    const r = verifyReport(report([finding({ quotes: q, lawRefs: [{ articleId: "IH-232", paragraph: "232.9" }] })]), SEGMENTS, [IH232]);
    expect(r.findings[0]!.basis).toBe("advice");
  });

  it("хуулийн үндэслэлгүй атлаа «хууль бус» гэсэн тайлбар → needsReview", () => {
    const r = verifyReport(
      report([finding({ quotes: q, explanation: "Энэ заалт хууль бус." })]),
      SEGMENTS,
      [IH232],
    );
    expect(r.findings[0]!.needsReview).toBe(true);
    expect(LAW_WORDS.test("Иргэний хуулийн дагуу")).toBe(true);
    expect(LAW_WORDS.test("найруулгыг хуулж авна уу")).toBe(false);
  });

  it("хуулийн үндэслэлтэй бол «хууль» дурдаж болно", () => {
    const r = verifyReport(
      report([finding({ quotes: q, explanation: "Хуулиар анзын нийт дүнг хязгаарласан.", lawRefs: [{ articleId: "IH-232", paragraph: "232.4" }] })]),
      SEGMENTS,
      [IH232],
    );
    expect(r.findings[0]!.needsReview).toBeFalsy();
  });
});

describe("verifyReport — «:»-ээр төгссөн хэсэг", () => {
  const par = (num: string, text: string) => ({ num, text, notes: [] });
  const LAW: LawArticleData = { ...IH232, id: "IH-1", number: "1", title: "Жишээ", paragraphs: [par("1.2", "Дараах үндэслэлээр гэрээг цуцалж болно:"), par("1.2.1", "төлбөрөө төлөөгүй;"), par("1.2.2", "эд хөрөнгийг гэмтээсэн."), par("1.3", "Бусад хэсэг.")] };
  const refs = (...nums: string[]) => {
    const quotes = [{ segmentId: "S2", text: "Алдангийн нийт хэмжээ хязгааргүй" }];
    return verifyReport(report([finding({ quotes, lawRefs: nums.map((paragraph) => ({ articleId: "IH-1", paragraph })) })]), SEGMENTS, [LAW]).findings[0]!.law.map((l) => l.paragraphs.map((p) => p.num));
  };

  it("дэд заалттайгаа хамт гарна, өөр хэсэг нэмэгдэхгүй", () => expect(refs("1.2")).toEqual([["1.2", "1.2.1", "1.2.2"]]));
  it("тусад нь дурдсан дэд заалт давхардахгүй; ганцаараа бол хэвээр", () => {
    expect(refs("1.2.1", "1.2", "1.3")).toEqual([["1.2", "1.2.1", "1.2.2"], ["1.3"]]);
    expect(refs("1.2.1")).toEqual([["1.2.1"]]);
  });
});

describe("verifyReport — дутуу зүйл, дүгнэлт", () => {
  const missing = (p: Partial<RawMissing>): RawMissing => ({
    id: p.id ?? "M1",
    title: p.title ?? "Хүлээлцэх акт байхгүй",
    why: "Эд хогшлын жагсаалтгүй бол маргаан гарна.",
    searchTerms: p.searchTerms ?? ["хүлээлцэх акт", "эд хогшлын жагсаалт"],
    lawRefs: [],
  });

  it("хайсан үг гэрээнд байвал «дутуу» гэж харуулахгүй", () => {
    const r = verifyReport(report([], [missing({ searchTerms: ["барьцааны мөнгө"] })]), SEGMENTS, []);
    expect(r.missing).toHaveLength(0);
    expect(r.dropped.missing).toBe(1);
  });

  it("хайсан үггүй дутуу зүйл хасагдана, байхгүй үгтэй нь үлдэнэ", () => {
    const r = verifyReport(report([], [missing({ id: "M1", searchTerms: [] }), missing({ id: "M2" })]), SEGMENTS, []);
    expect(r.missing.map((m) => m.id)).toEqual(["M2"]);
  });

  it("эрсдэлийн түвшин, хамгийн чухал 3 (high → low, тогтвортой)", () => {
    const qs = (t: string) => [{ segmentId: "S2", text: t }];
    const r = verifyReport(
      report([
        finding({ id: "A", title: "Бага", severity: "low", quotes: qs("Алдангийн нийт хэмжээ хязгааргүй") }),
        finding({ id: "B", title: "Өндөр1", severity: "high", quotes: qs("хоног тутамд төлбөрийн 2 хувиар") }),
        finding({ id: "C", title: "Дунд", severity: "medium", quotes: qs("Алдангийн нийт хэмжээ хязгааргүй") }),
        finding({ id: "D", title: "Өндөр2", severity: "high", quotes: qs("Алдангийн нийт хэмжээ хязгааргүй") }),
      ]),
      SEGMENTS,
      [],
    );
    expect(r.riskLevel).toBe("high");
    expect(r.top).toEqual(["Өндөр1", "Өндөр2", "Дунд"]);
    expect(r.findings.map((f) => f.id)).toEqual(["B", "D", "C", "A"]);
    expect(verifyReport(report([]), SEGMENTS, []).riskLevel).toBe("low");
  });
});

describe("segmentTranscript", () => {
  it("дугаарласан заалтаар хувааж, хуудсыг хадгална", () => {
    const segs = segmentTranscript([
      { page: 1, unreadable: 0, text: "ТҮРЭЭСИЙН ГЭРЭЭ\n\n1. Талууд: Түрээслүүлэгч Б.Бат, түрээслэгч Д.Дорж нар энэхүү гэрээг байгуулав.\n2. Гэрээний хугацаа нэг жил бөгөөд талууд тохиролцож сунгаж болно." },
      { page: 2, unreadable: 0, text: "3. Сарын түрээсийн төлбөр 1 200 000 төгрөг байна.\n\n\nГарын үсэг:" },
    ]);
    expect(segs.map((s) => s.id)).toEqual(segs.map((_, i) => `S${i + 1}`));
    expect(segs.every((s) => s.text.trim().length > 0)).toBe(true);
    expect(segs.find((s) => s.text.includes("1 200 000"))!.page).toBe(2);
    expect(segs.some((s) => s.text.startsWith("ТҮРЭЭСИЙН ГЭРЭЭ") && s.text.includes("1. Талууд"))).toBe(true);
    expect(segs.find((s) => s.text.includes("2. Гэрээний хугацаа"))!.text).not.toContain("1. Талууд");
  });

  it("хоосон хуудас хэсэггүй", () => {
    expect(segmentTranscript([{ page: 1, unreadable: 0, text: "   \n " }])).toEqual([]);
  });
});

describe("зүйлийн «Тайлбар»", () => {
  const note = "Тайлбар: Энэ зүйлийн 1 дэх хэсэгт заасан үйлдлийн улмаас бага хэмжээний хохирол учруулсан бол гэмт хэрэгт тооцохгүй.";
  const a: LawArticleData = { ...IH232, id: "L11634-17.1", lawCode: "L11634", number: "17.1", paragraphs: [{ num: "1", text: "Бусдын эд хөрөнгийг хулгайлсан бол шийтгэнэ.", notes: [] }, { num: "", text: note, notes: [] }] };
  const check = (quote: string | undefined) => verifyLawRefs([{ articleId: a.id, paragraph: "Тайлбар", ...(quote ? { quote } : {}) }], new Map([[a.id, a]]), { lawRefs: 0 });
  it("дугааргүй ч ишлэл нь яг таарвал зөвшөөрнө", () => {
    expect(check("бага хэмжээний хохирол учруулсан бол гэмт хэрэгт тооцохгүй")[0]!.paragraphs).toEqual([{ num: "", text: note, notes: [] }]);
    expect(check("их хэмжээний хохирол учруулсан бол")).toEqual([]);
    expect(check(undefined)).toEqual([]);
  });
});
