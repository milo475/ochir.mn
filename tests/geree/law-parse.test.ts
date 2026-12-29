import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseLawHtml } from "@/lib/geree/laws/parse";

const html = readFileSync(new URL("../fixtures/legalinfo-ih-excerpt.html", import.meta.url), "utf8");
const URL_IH = "https://legalinfo.mn/mn/detail?lawId=299";

describe("parseLawHtml (legalinfo.mn)", () => {
  const law = parseLawHtml(html, "IH", URL_IH);
  const byId = (id: string) => law.articles.find((a) => a.id === id);

  it("хуулийн нэр <title>-аас", () => {
    expect(law.title).toBe("ИРГЭНИЙ ХУУЛЬ");
  });

  it("зүйлүүд баримтын дарааллаар, оршил/бүлгийн гарчиг орохгүй", () => {
    expect(law.articles.map((a) => a.id)).toEqual(["IH-1", "IH-230", "IH-231", "IH-232", "IH-233"]);
  });

  it("зүйлийн гарчиг, дугаар, эх сурвалж", () => {
    const a = byId("IH-232")!;
    expect(a.number).toBe("232");
    expect(a.title).toBe("Анз");
    expect(a.lawCode).toBe("IH");
    expect(a.sourceUrl).toBe(URL_IH);
    expect(byId("IH-231")!.title).toBe("Үүргийн гүйцэтгэлийг хангах арга");
  });

  it("хэсгүүд дугаартай, текст нь яг эх сурвалжаар", () => {
    const a = byId("IH-232")!;
    expect(a.paragraphs.map((p) => p.num)).toEqual(["232.1", "232.2", "232.3", "232.4", "232.5", "232.6", "232.7", "232.8"]);
    const p4 = a.paragraphs.find((p) => p.num === "232.4")!;
    expect(p4.text).toBe(
      "Анз нь торгууль, алданги гэсэн төрөлтэй байна. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй.",
    );
    expect(byId("IH-231")!.paragraphs.map((p) => p.num)).toContain("231.1.6");
  });

  it("«/…/» тэмдэглэл өмнөх хэсэгт наалдана, мөр дундах /…/ текстэд үлдэнэ", () => {
    const p3 = byId("IH-232")!.paragraphs.find((p) => p.num === "232.3")!;
    expect(p3.notes).toHaveLength(1);
    expect(p3.notes[0]).toContain("2011 оны 12 дугаар сарын 15");
    const p230 = byId("IH-230")!;
    expect(p230.paragraphs.find((p) => p.num === "230.2")!.notes[0]).toContain("2022 оны 12 дугаар сарын 23");
    expect(p230.paragraphs.find((p) => p.num === "230.3")!.text).toContain("/эс үйлдэхүй/");
  });

  it("бүлгийн гарчиг (АРВАН ЕСДҮГЭЭР БҮЛЭГ, «Үүргийн гүйцэтгэлийг хангах арга») өмнөх зүйлд наалдахгүй", () => {
    const p230 = byId("IH-230")!;
    expect(p230.paragraphs.map((p) => p.num)).toEqual(["230.1", "230.2", "230.3"]);
    expect(p230.text).not.toContain("БҮЛЭГ");
    expect(p230.text).not.toContain("Үүргийн гүйцэтгэлийг хангах арга");
  });

  it("«Хэвлэх» болон хажуугийн том үсгийн жагсаалт орохгүй", () => {
    const all = law.articles.flatMap((a) => a.paragraphs.map((p) => p.text)).join("\n");
    expect(all).not.toContain("Хэвлэх");
    expect(all).not.toContain("АНЗ НЬ ТОРГУУЛЬ");
  });

  it("text нь «дугаар.текст» мөрүүд", () => {
    expect(byId("IH-233")!.text.split("\n")[0]).toBe(
      "233.1.Гэрээнд оролцогч нэг тал нь гэрээ байгуулсны нотолгоо болгон нөгөө талдаа төлбөл зохих төлбөрт оролцуулан урьдчилан өгсөн мөнгийг дэнчин гэнэ.",
    );
  });

  it("зүйлийн толгойгүй (тогтоол) баримт — нэг зүйл болгоно", () => {
    const doc = `<html><head><title>ТОГТООЛ</title></head><body><div class="main-huuliin-content">
      <p>МОНГОЛ УЛСЫН ЗАСГИЙН ГАЗРЫН ТОГТООЛ</p><p>1.Нэгдүгээр заалт.</p><p>2.Хоёрдугаар заалт.</p><p>2.1.Дэд заалт.</p></div></body></html>`;
    const r = parseLawHtml(doc, "ZG406", "u");
    expect(r.articles).toHaveLength(1);
    expect(r.articles[0]!.id).toBe("ZG406-1");
    expect(r.articles[0]!.paragraphs.map((p) => p.num)).toEqual(["1", "2", "2.1"]);
  });

  // legalinfo.mn: хуулийн хуудсанд 2 дахь .main-huuliin-content нь англи орчуулга; монгол текст гарын үсгээр төгсдөг
  it("англи орчуулгын хэсэг, гарын үсгийн мөр сүүлийн зүйлд наалдахгүй", () => {
    const doc = `<html><head><title>ХӨДӨЛМӨРИЙН ТУХАЙ</title></head><body>
      <div class="main-huuliin-content"><p>166 дугаар зүйл.Хууль хүчин төгөлдөр болох</p>
        <p>166.1.Энэ хуулийг 2022 оны 1 дүгээр сарын 1-ний өдрөөс эхлэн дагаж мөрдөнө.</p>
        <p>МОНГОЛ УЛСЫН ИХ ХУРЛЫН ДАРГА С.ТӨМӨР-ОЧИР</p></div>
      <div class="main-huuliin-content"><p>A</p><p>LAW OF MONGOLIA</p><p>Article 166. Entry into force</p>
        <p>166.1. This law shall come into force on January 1, 2022.</p>
        <p>CHAIRMAN OF THE STATE GREAT KHURAL OF MONGOLIA G.ZANDANSHATAR</p></div></body></html>`;
    const r = parseLawHtml(doc, "HT", "u");
    expect(r.articles.map((a) => a.id)).toEqual(["HT-166"]);
    expect(r.articles[0]!.paragraphs).toEqual([
      { num: "166.1", text: "Энэ хуулийг 2022 оны 1 дүгээр сарын 1-ний өдрөөс эхлэн дагаж мөрдөнө.", notes: [] },
    ]);
  });

  // legalinfo.mn: нэмэгдсэн зүйл, хэсгийг «42<sup>1</sup>» гэж бичдэг (дараа нь зай заримдаа байхгүй).
  // Текстээр нь уншвал «421», «61» болж жинхэнэ 61-р зүйлтэй давхцаж, эсвэл өмнөх зүйлд наалддаг байв.
  it("дээд индекстэй зүйл (6¹, 42¹) тусдаа зүйл болно, «61» гэж уншигдахгүй", () => {
    const doc = `<html><head><title>ДААТГАЛЫН ТУХАЙ</title></head><body><div class="main-huuliin-content">
      <p>6 дугаар зүйл.Даатгалын ангилал</p><p>6.1.Даатгал нь ангилалтай.</p>
      <p>6<sup>1</sup> дүгээр зүйл.Даатгагчийн бусад үйл ажиллагаа</p><p>6<sup>1</sup>.1.Даатгагч нь баталгаа гаргаж болно.</p>
      <p>42 дугаар зүйл. Хэлцлийн хэлбэр</p><p>42.10.Энэ хуулийн 42<sup>1</sup>.1-д зааснаас бусад тохиолдолд хүчин төгөлдөр бус.</p>
      <p>42<sup>1 </sup>дүгээр зүйл. Цахим хэлбэрээр хийх хэлцэл</p><p>42<sup>1&nbsp;</sup>.1. Цахим хэлбэрээр хийж болно.</p>
      <p>61 дүгээр зүйл. Үйл ажиллагааны шалгалт</p><p>61.1.Шалгалт хийнэ.</p></div></body></html>`;
    const arts = parseLawHtml(doc, "DT", "u").articles;
    const by = (id: string) => arts.find((a) => a.id === id)!;
    expect(arts.map((a) => a.id)).toEqual(["DT-6", "DT-6¹", "DT-42", "DT-42¹", "DT-61"]);
    expect(by("DT-6¹")).toMatchObject({ number: "6¹", title: "Даатгагчийн бусад үйл ажиллагаа" });
    expect(by("DT-6¹").paragraphs).toEqual([{ num: "6¹.1", text: "Даатгагч нь баталгаа гаргаж болно.", notes: [] }]);
    expect(by("DT-42").paragraphs).toEqual([{ num: "42.10", text: "Энэ хуулийн 42¹.1-д зааснаас бусад тохиолдолд хүчин төгөлдөр бус.", notes: [] }]);
    expect(by("DT-42¹").title).toBe("Цахим хэлбэрээр хийх хэлцэл");
    expect(by("DT-42¹").paragraphs).toEqual([{ num: "42¹.1", text: "Цахим хэлбэрээр хийж болно.", notes: [] }]);
    expect(by("DT-61").title).toBe("Үйл ажиллагааны шалгалт");
  });

  // Иргэний хууль, Хөдөлмөрийн тухай хуульд дэд бүлгийн гарчиг жижиг үсгээр: «Хоёрдугаар дэд бүлэг», дараа нь нэр
  it("жижиг үсгийн дэд бүлгийн гарчиг ба нэр өмнөх зүйлийн сүүлийн хэсэгт наалдахгүй", () => {
    const doc = `<html><head><title>ИРГЭНИЙ ХУУЛЬ</title></head><body><div class="main-huuliin-content">
      <p>261 дүгээр зүйл. Гэм хорыг арилгах</p><p>261.1.Худалдагч хохирлыг арилгана.</p>
      <p>Хоёрдугаар дэд бүлэг</p><p>Зээлээр худалдах-худалдан авах</p>
      <p>262 дугаар зүйл. Зээлээр худалдах-худалдан авах гэрээ</p><p>262.1.Худалдагч эд хөрөнгийг шилжүүлнэ.</p>
      <p>350 дугаар зүйл. Ажил гүйцэтгэгчийн үүрэг</p><p>350.3.Ажил гүйцэтгэгч дараахь тохиолдолд мэдэгдэнэ:</p>
      <p>а/ материал тохиромжгүй бол;</p><p>Арван нэгдүгээр дэд бүлэг</p><p>Хадгалалт</p></div></body></html>`;
    const arts = parseLawHtml(doc, "IH", "u").articles;
    expect(arts.map((a) => a.id)).toEqual(["IH-261", "IH-262", "IH-350"]);
    expect(arts[0]!.paragraphs).toEqual([{ num: "261.1", text: "Худалдагч хохирлыг арилгана.", notes: [] }]);
    // «а/ …» нь заалтын үргэлжлэл — хэсэгтээ үлдэнэ
    expect(arts[2]!.paragraphs).toEqual([{ num: "350.3", text: "Ажил гүйцэтгэгч дараахь тохиолдолд мэдэгдэнэ: а/ материал тохиромжгүй бол;", notes: [] }]);
  });

  // Хүчингүй болсон хуулийн хуудсанд эхний таб «Хүчингүй эрх зүйн акт» (lawId 7090), хүчинтэйд «Эрх зүйн акт»
  it("legalinfo.mn-ийн хуулийн төлөвийг (хүчинтэй/хүчингүй) табаас уншина", () => {
    const page = (label: string) =>
      `<html><head><title>T</title></head><body><ul class="tw-main-menu"><li><a href="/x">Хүчингүй эрх зүйн акт</a></li></ul>
      <ul class="nav nav-tabs nav-tabs-highlight mb-0"><li class="nav-item "><a href="#bordered-tab1" class="nav-link active " data-toggle="tab"><img src="d.svg"> ${label} </a></li></ul>
      <div class="main-huuliin-content"><p>1 дүгээр зүйл. А</p><p>1.1.Текст.</p></div></body></html>`;
    expect(parseLawHtml(page("Эрх зүйн акт"), "IH", "u").status).toBe("valid");
    expect(parseLawHtml(page("Хүчингүй эрх зүйн акт"), "IH", "u").status).toBe("repealed");
    expect(parseLawHtml(page("Үйлчлэл зогссон эрх зүйн акт"), "IH", "u").status).toBe("suspended");
    expect(parseLawHtml(html, "IH", URL_IH).status).toBe("unknown");
  });

  it("legalinfo.mn-ийн эвдэрсэн тэмдэглэгээний үлдэгдэл текстэд орохгүй, дугаар нь танигдана (ИХ 196.1.8)", () => {
    const doc = `<html><head><title>Т</title></head><body><div class="main-huuliin-content"><p>196 дугаар зүйл. Гэрээ байгуулах</p><p>196.1.7.хариу;</p>
      <p style="padding-left: 3rem; "><p style="padding-left: 3rem; >text-align:justify">196.1.8.цахим хэлбэрээр гэрээ хийх бол;</p></div></body></html>`;
    expect(parseLawHtml(doc, "IH", "u").articles[0]!.paragraphs).toEqual([
      { num: "196.1.7", text: "хариу;", notes: [] },
      { num: "196.1.8", text: "цахим хэлбэрээр гэрээ хийх бол;", notes: [] },
    ]);
  });

  it("тогтоолын гарын үсгийн мөрүүд сүүлийн заалтад наалдахгүй", () => {
    const doc = `<html><head><title>ТОГТООЛ</title></head><body><div class="main-huuliin-content">
      <p>МОНГОЛ УЛСЫН ЗАСГИЙН ГАЗРЫН ТОГТООЛ</p><p>4.Дөрөвдүгээр заалт.</p><p>5.Сайд нарт тус тус үүрэг болгосугай.</p>
      <p>МОНГОЛ УЛСЫН ЕРӨНХИЙ САЙД Н.УЧРАЛ</p><p>ХУУЛЬ ЗҮЙ, ДОТООД ХЭРГИЙН САЙД Г.ТЭМҮҮЛЭН</p></div></body></html>`;
    const p = parseLawHtml(doc, "ZG406", "u").articles[0]!.paragraphs;
    expect(p.map((x) => x.num)).toEqual(["4", "5"]);
    expect(p[1]!.text).toBe("Сайд нарт тус тус үүрэг болгосугай.");
  });
});
