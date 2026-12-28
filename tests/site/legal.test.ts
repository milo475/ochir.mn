import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { siteDescription } from "@/lib/site";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

describe("Нууцлалын бодлого — зөвхөн хувь хүнд + чат (12/19)", () => {
  const src = read("app/privacy/page.tsx");

  it("хуучин холбоосууд буух хэсэг хэвээр: #geree, #gomdol, #hurgelt-app, #delete", () => {
    for (const id of ["geree", "gomdol", "hurgelt-app", "delete"]) expect(src).toContain(`id="${id}"`);
  });

  it("хүргэлтийн нууцлал хүргэлтийн сайт руу заана", () => {
    expect(src).toContain("DELIVERY_SITE_URL");
  });

  it("худал/хасагдсан зүйлгүй: өдөр тутмын нөөц, хүргэгч, газрын зураг, захиалгын маягт", () => {
    expect(src).not.toMatch(/өдөр бүр\s+автоматаар\s+нөөцөлдөг|Хүргэгч:|Газрын зураг:|Захиалгын маягт:/);
  });

  it("чатын мессеж манай системд хадгалагддагийг хэлнэ", () => {
    expect(src).toMatch(/манай системд хадгал/);
  });
});

describe("Үйлчилгээний нөхцөл — зөвхөн хувь хүнд (12/19)", () => {
  const src = read("app/terms/page.tsx");

  it("#geree, #gomdol хэвээр; хүргэлтийн нөхцөл хүргэлтийн сайт руу", () => {
    expect(src).toContain('id="geree"');
    expect(src).toContain('id="gomdol"');
    expect(src).toContain("DELIVERY_SITE_URL");
  });

  it("хүргэлт, нэмэлт үйлчилгээ, вэбийн заалтгүй", () => {
    expect(src).not.toMatch(/Хүргэлтийн нөхцөл|Карго татах|Дэлгүүрийн үүрэг|Вэб сайт &amp; систем|ADDON_PRICE|PRICE\./);
  });
});

describe("мета", () => {
  it.each([false, true])("сайтын тайлбар хувь хүнд (Гэрээ бичүүлэх нээлттэй: %s)", (drafting) => {
    expect(siteDescription(drafting)).not.toMatch(/хүргэлт|вэб сайт|автоматжуулалт/i);
    expect(siteDescription(drafting)).toMatch(/гэрээ/i);
  });

  it("robots-д хасагдсан /order/success алга", () => {
    expect(JSON.stringify(robots())).not.toContain("/order");
  });

  it("нүүрний OG, layout-ын түлхүүр үг хувь хүнд", () => {
    for (const p of ["app/opengraph-image.tsx", "app/layout.tsx", "public/manifest.webmanifest", "lib/og.tsx", "components/faq/FaqBrowser.tsx"]) {
      expect(read(p)).not.toMatch(/хүргэлт|Хүргэлт|автоматжуулалт|онлайн дэлгүүр/);
    }
  });
});
