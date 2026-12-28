import { describe, expect, it } from "vitest";
import { allFaq, faqCategories } from "@/data/faq";
import { DELIVERY_SITE_URL } from "@/lib/site";

describe("Асуулт (FAQ) — зөвхөн хувь хүнд (12/19)", () => {
  it("ангилал: Ерөнхий, Гэрээ шалгах, Гомдол бичих", () => {
    expect(faqCategories(false).map((c) => c.id)).toEqual(["general", "geree", "gomdol"]);
  });

  it("хүргэлт, вэб хаана байгааг хэлнэ — хүргэлтийн сайтын хаягтай, вэб нь чатаар", () => {
    const general = faqCategories(false).find((c) => c.id === "general")!;
    const moved = general.items.find((i) => i.q === "Хүргэлт, вэб сайтын үйлчилгээ хаана байна?");
    expect(moved).toBeDefined();
    expect(moved!.a).toContain(new URL(DELIVERY_SITE_URL).host);
    expect(moved!.a).toMatch(/Messenger/);
  });

  it("хасагдсан хуудас, захиалгын маягт, бизнесийн үнийг дурдахгүй", () => {
    for (const f of allFaq(true)) {
      expect(f.a).not.toMatch(/\/order|\/pricing|Захиалгын хэсэг|7 000₮|Давтан хүргэлт \d|карго/i);
    }
  });

  it("allFaq нь бүх ангиллын асуулт", () => {
    expect(allFaq(true).length).toBe(faqCategories(true).reduce((n, c) => n + c.items.length, 0));
  });
});
