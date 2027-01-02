import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CheckPage } from "@/components/geree/CheckPage";
import { ComplaintPage } from "@/components/gomdol/ComplaintPage";
import { allFaq } from "@/data/faq";
import type { CheckView } from "@/lib/geree/service";
import type { ComplaintView } from "@/lib/gomdol/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));

/** Төлсөн хүн бичгээ авна, гарахгүй бол буцаана, гарсан бол буцаахгүй (2026-12-23, эзний шийдвэр) */
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\s+/g, " ");

const check: CheckView = {
  id: "chk-1234",
  orderNo: "OS-7K3F9Q",
  type: "rental",
  typeLabel: "Байр түрээс",
  status: "READING",
  pageCount: 3,
  priceMnt: 15000,
  reuploadAvailable: false,
  delayed: false,
  refunded: false,
  report: null,
  transcript: null,
  context: null,
  switches: 0,
  createdAt: "2026-12-23T02:00:00.000Z",
  deleteAt: null,
  inAccount: false,
  message: null,
};
const complaint: ComplaintView = {
  id: "cmp-1234",
  orderNo: "OS-7K3F9Q",
  door: "none",
  type: "rental",
  typeLabel: "Түрээс",
  status: "WRITING",
  priceMnt: 15000,
  revisionAvailable: false,
  kindFixed: false,
  reading: false,
  transcript: null,
  pageCount: 0,
  reuploadAvailable: false,
  delayed: false,
  refunded: false,
  input: null,
  reviseInput: null,
  result: null,
  createdAt: "2026-12-23T02:00:00.000Z",
  doneAt: null,
  deleteAt: null,
  inAccount: false,
  message: null,
};
const checkHtml = (o: Partial<CheckView>) => renderToStaticMarkup(createElement(CheckPage, { token: "t".repeat(32), initial: { ...check, ...o } }));
const complaintHtml = (o: Partial<ComplaintView>) => renderToStaticMarkup(createElement(ComplaintPage, { token: "t".repeat(32), initial: { ...complaint, ...o } }));

describe("захиалгын дугаар хэрэглэгчид харагдана", () => {
  it("гэрээ шалгалт, гомдлын хуудас бүх төлөвт", () => {
    for (const status of ["AWAITING_PAYMENT", "READING", "NEEDS_REUPLOAD", "FAILED", "DONE"] as const) expect(checkHtml({ status })).toContain("OS-7K3F9Q");
    for (const status of ["AWAITING_PAYMENT", "WRITING", "NEEDS_REVISION", "NEEDS_REUPLOAD", "FAILED", "DONE"] as const) expect(complaintHtml({ status })).toContain("OS-7K3F9Q");
  });
});

describe("удааширвал хэрэглэгчийг орхихгүй", () => {
  it("дахин оролдож байгааг хэлнэ, хуудсаа хааж болохыг хэлнэ", () => {
    for (const html of [checkHtml({ delayed: true }), complaintHtml({ delayed: true, door: "signed" })]) {
      expect(html).toMatch(/Ердийнхөөс удаж байна/);
      expect(html).toMatch(/бэлэн болтол/);
    }
    // Бэлэн заалтаас гардаг бичиг удаах ганц шалтгаан: хууль өөрчлөгдсөнийг шалгаж байна
    const law = complaintHtml({ delayed: true });
    expect(law).toMatch(/Ердийнхөөс удаж байна/);
    expect(law).toMatch(/legalinfo\.mn-тэй дахин тулгаж байна/);
    expect(law).toMatch(/дахин төлбөр авахгүй/);
    expect(checkHtml({})).not.toMatch(/Ердийнхөөс удаж байна/);
  });

  it("дахин оруулах маягт нээлттэй; хязгаар дууссан бол холбоо барих", () => {
    expect(checkHtml({ status: "NEEDS_REUPLOAD", reuploadAvailable: true, message: "x" })).toMatch(/Дахин илгээх/);
    const over = checkHtml({ status: "NEEDS_REUPLOAD", reuploadAvailable: false, message: "x" });
    expect(over).toMatch(/Messenger/);
    expect(complaintHtml({ status: "NEEDS_REUPLOAD", reuploadAvailable: false, message: "x" })).toMatch(/Messenger/);
    expect(complaintHtml({ status: "NEEDS_REVISION", revisionAvailable: false, message: "x" })).toMatch(/Messenger/);
  });

  it("мэдээлэл нь устсан бол асуултуудыг шинээр бөглүүлнэ", () => {
    expect(complaintHtml({ status: "NEEDS_REVISION", revisionAvailable: true, message: "Төлбөр тань орсон байна." })).toContain('id="problem-name"');
    expect(complaintHtml({ status: "NEEDS_REVISION", revisionAvailable: true, door: "signed", message: "Төлбөр тань орсон байна." })).toContain('id="problem-name"');
  });

  it("дахин бичиж чадаагүй бол өмнөх бичиг дээр нь шалтгааныг хэлнэ", () => {
    expect(complaintHtml({ status: "DONE", message: "Өмнөх бичиг тань хэвээр байгаа." })).toContain("Өмнөх бичиг тань хэвээр байгаа.");
  });
});

describe("буцаалтын дүрэм бүх хуудсанд ижил", () => {
  const faq = allFaq(true).map((i) => i.a).filter((a) => /төлбөрийг тань буцаана|төлбөрийг буцаана/.test(a));

  it("«нэг удаа» гэсэн хуучин хязгаар үлдээгүй", () => {
    const all = [read("app/page.tsx"), read("app/terms/page.tsx"), read("app/services/geree/page.tsx"), read("app/services/gomdol/page.tsx"), read("components/geree/CheckPage.tsx"), read("components/gomdol/ComplaintPage.tsx"), ...faq].join("\n");
    expect(all).not.toMatch(/нэг удаа (нэмэлт төлбөргүй|үнэгүй) дахин (оруул|уншина)/i);
    expect(all).not.toMatch(/нэг удаа дахин оруулах/i);
  });

  it("бичиг гарахгүй бол буцаана, бэлэн бичгийнхийг буцаадаггүй — нүүр, FAQ, үйлчилгээ, нөхцөл", () => {
    expect(faq.length).toBeGreaterThanOrEqual(3);
    for (const t of [read("app/page.tsx"), read("app/services/geree/page.tsx"), read("app/services/gomdol/page.tsx"), ...faq]) {
      expect(t).toMatch(/буцаана/);
      expect(t).toMatch(/төлбөрийг буцаадаггүй/);
    }
    const terms = read("app/terms/page.tsx");
    expect(terms.match(/төлбөрийг буцаахгүй/g)?.length).toBeGreaterThanOrEqual(2);
    expect(terms).toMatch(/хуульд өөрөөр заасан/i);
  });
});
