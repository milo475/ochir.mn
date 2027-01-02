import { describe, expect, it } from "vitest";
import { clipSentences, hasArticleNumber, mentionsRecipient, numbersIn, sanitizeNumbers, startsWordAt } from "@/lib/gomdol/verify";

describe("AI-ийн өгүүлбэрийг шалгах туслахууд", () => {
  it("зүйл, хэсгийн дугаарыг таньж, огноо, мөнгөн дүнг дугаар гэж андуурахгүй", () => {
    for (const s of ["Иргэний хуулийн 254 дүгээр зүйлд заасан", "254.1-д заасны дагуу", "82¹.1 дэх хэсэг", "зүйлийн 3"]) expect(hasArticleNumber(s), s).toBe(true);
    for (const s of ["12 сарын 1-нд 450 000 төгрөг", "0.1 хувь", "3 дугаар хороо"]) expect(hasArticleNumber(s), s).toBe(false);
  });
  it("хүний бичээгүй тоог «[…]» болгоно", () => {
    expect(numbersIn("450 000 төгрөг, 1,200,000 ба 0.1 хувь")).toEqual(new Set(["450000", "1200000", "0.1"]));
    expect(sanitizeNumbers("2026 онд 450,000", new Set(["450000"]))).toEqual({ text: "[…] онд 450,000", count: 1 });
  });
  it("байгууллагын нэр хуульд үгийн эхнээс, хүлээн авагчийнх нь нэрээр дурдагдсан эсэх", () => {
    expect(startsWordAt("гомдлоо шүүхэд гаргана", "шүүх")).toBe(true);
    expect(startsWordAt("эшүүх", "шүүх")).toBe(false);
    expect(mentionsRecipient("«Гэрэл» дэлгүүрийн удирдлагад", "Гэрэл дэлгүүр")).toBe(true);
    expect(mentionsRecipient("Өөр компанид", "Гэрэл дэлгүүр")).toBe(false);
  });
  it("өгүүлбэрийн дундуур тасдахгүй", () => {
    expect(clipSentences("Эхний өгүүлбэр. Хоёр дахь нь урт өгүүлбэр.", 25)).toBe("Эхний өгүүлбэр.");
    expect(clipSentences("Богино.", 25)).toBe("Богино.");
    expect(clipSentences("ганц урт өгүүлбэр цэггүй үргэлжилсээр", 12)).toMatch(/…$/);
  });
});
