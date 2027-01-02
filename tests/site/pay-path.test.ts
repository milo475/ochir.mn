import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CheckPage } from "@/components/geree/CheckPage";
import { UploadForm } from "@/components/geree/UploadForm";
import { ComplaintPage } from "@/components/gomdol/ComplaintPage";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import type { CheckView } from "@/lib/geree/service";
import type { CheckStatus } from "@/lib/geree/types";
import type { ComplaintView } from "@/lib/gomdol/service";
import type { ComplaintStatus, Door } from "@/lib/gomdol/types";
import { pageLink, shareLink } from "@/lib/share-link";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));

/** Маягтаас төлбөр хүртэлх зам (2026-12-25): линк хадгалах, нөхцөл унших, төлөх товчны доорх баталгаа */

const text = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "");
const common = { id: "a", orderNo: "A-1", priceMnt: 15000, pageCount: 1, reuploadAvailable: true, delayed: false, refunded: false, createdAt: "2026-12-25T00:00:00Z", deleteAt: null, inAccount: false, message: null };

const check = (status: CheckStatus) =>
  renderToStaticMarkup(
    createElement(CheckPage, { token: "t", initial: { ...common, type: "rental", typeLabel: "Түрээс", status, report: null, transcript: null, context: null, switches: 0 } satisfies CheckView }),
  );
const complaint = (status: ComplaintStatus, door: Door) =>
  renderToStaticMarkup(
    createElement(ComplaintPage, {
      token: "t",
      initial: { ...common, door, type: "rental", typeLabel: "Түрээс", status, revisionAvailable: false, kindFixed: false, reading: false, transcript: null, input: null, reviseInput: null, result: null, doneAt: null } satisfies ComplaintView,
    }),
  );
const form = renderToStaticMarkup(createElement(UploadForm, { pricing: DEFAULT_PRICING, ask: true }));

const PROMISE = "Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй. Төлсний дараа";
const NOTE = `${PROMISE} энэ хуудас руугаа буцаж ирээрэй. Асуух бол 6606-6688`;
const NOTE_BEFORE = `${PROMISE} манай сайт руу буцаж ирээрэй. Асуух бол 6606-6688`;

describe("гэрээний маягт: нөхцөл уншихад оруулсан зураг арилахгүй", () => {
  it.each(["/terms#geree", "/privacy#geree"])("%s шинэ цонхонд нээгдэнэ", (href) => {
    const a = form.match(new RegExp(`<a[^>]*href="${href}"[^>]*>`))?.[0];
    expect(a).toContain('target="_blank"');
    expect(a).toMatch(/rel="[^"]*noopener/);
  });
});

describe("«Энэ линкээ хадгалаарай»", () => {
  const COMPLAINT: ComplaintStatus[] = ["AWAITING_PAYMENT", "PAID", "WRITING", "NEEDS_REVISION", "NEEDS_REUPLOAD", "DONE", "FAILED"];
  it.each(COMPLAINT)("гомдлын хоёр замд харагдана: %s", (s) => {
    for (const door of ["none", "signed"] as const) {
      const html = complaint(s, door);
      expect(html).toContain("Энэ линкээ хадгалаарай");
      expect(html).toContain("Линк хуулах");
      expect(html).toContain("бусдад өгөхгүй байгаарай");
    }
  });

  it("гэрээний хуудсанд харагдана; устсан, хугацаа дууссанд харагдахгүй", () => {
    for (const s of ["AWAITING_PAYMENT", "READING", "DONE", "FAILED"] as const) expect(check(s)).toContain("Энэ линкээ хадгалаарай");
    for (const s of ["DELETED", "EXPIRED"] as const) for (const html of [check(s), complaint(s, "none")]) expect(html).not.toContain("линкээ хадгалаарай");
  });

  it("зөвхөн хуудасны өөрийн линк, нэмэлтгүй", () => {
    expect(pageLink(new URL("https://ochirservice.com/gomdol/abc?paid=1#x"))).toBe("https://ochirservice.com/gomdol/abc");
  });

  it("цэсийг хаавал алдаа биш, хуулахгүй; нээгдэхгүй бол хуулна", async () => {
    const reject = (name: string) => () => Promise.reject(Object.assign(new Error(name), { name }));
    const writeText = vi.fn(() => Promise.resolve());
    const clipboard = { writeText };
    expect(await shareLink({ share: () => Promise.resolve(), clipboard }, "t", "u")).toBe("shared");
    expect(await shareLink({ share: reject("AbortError"), clipboard }, "t", "u")).toBe("closed");
    expect(writeText).not.toHaveBeenCalled();
    expect(await shareLink({ share: reject("NotAllowedError"), clipboard }, "t", "u")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("u");
    expect(await shareLink({ share: reject("NotAllowedError") }, "t", "u")).toBe("failed");
  });
});

describe("төлөх товчны доорх баталгаа, утас", () => {
  it("төлбөр хүлээх хуудсууд: эзний бичсэн үг яг хэвээрээ, утас дарж залгана", () => {
    for (const html of [check("AWAITING_PAYMENT"), complaint("AWAITING_PAYMENT", "none"), complaint("AWAITING_PAYMENT", "signed")]) {
      expect(text(html)).toContain(NOTE);
      expect(html).toContain('href="tel:+97666066688"');
    }
    expect(text(complaint("DONE", "none"))).not.toContain(PROMISE);
  });

  it("маягтууд: «энэ хуудас» биш «манай сайт»", () => {
    expect(text(form)).toContain(NOTE_BEFORE);
    // «Шалгаад илгээх» алхам хөтөчийн төлөвөөс хамаардаг тул кодыг нь шалгана
    expect(readFileSync("components/gomdol/v3/Wizard.tsx", "utf8")).toContain('after={p.mode === "create" && <PayNote before />}');
  });
});
