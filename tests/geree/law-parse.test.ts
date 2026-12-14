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

  it("тогтоолын гарын үсгийн мөрүүд сүүлийн заалтад наалдахгүй", () => {
    const doc = `<html><head><title>ТОГТООЛ</title></head><body><div class="main-huuliin-content">
      <p>МОНГОЛ УЛСЫН ЗАСГИЙН ГАЗРЫН ТОГТООЛ</p><p>4.Дөрөвдүгээр заалт.</p><p>5.Сайд нарт тус тус үүрэг болгосугай.</p>
      <p>МОНГОЛ УЛСЫН ЕРӨНХИЙ САЙД Н.УЧРАЛ</p><p>ХУУЛЬ ЗҮЙ, ДОТООД ХЭРГИЙН САЙД Г.ТЭМҮҮЛЭН</p></div></body></html>`;
    const p = parseLawHtml(doc, "ZG406", "u").articles[0]!.paragraphs;
    expect(p.map((x) => x.num)).toEqual(["4", "5"]);
    expect(p[1]!.text).toBe("Сайд нарт тус тус үүрэг болгосугай.");
  });
});
