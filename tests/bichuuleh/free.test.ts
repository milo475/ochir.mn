// Серверийнх шиг бүх төрлийг бүртгэнэ (хөтөч бүлгээр нь татдаг: lib/bichuuleh/load.ts)
import "@/lib/bichuuleh/registry";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { buildContract, contractText } from "@/lib/bichuuleh/build";
import { FREE_KINDS } from "@/lib/bichuuleh/free/kinds";
import { fromFree, typeOfFree } from "@/lib/bichuuleh/legacy";
import type { DraftInput, FreeDoc, FreeItem } from "@/lib/bichuuleh/types";
import { contractPdf } from "@/lib/pdf/document";

/** AI-аар бичүүлж байсан «Өөр гэрээ, бичиг»: шинээр захиалахгүй, өмнө төлснийг нь хэвээр нь харуулна */
const TEXT = "Өргөдөл, гомдлыг хүлээн авснаас хойш гуч хоногийн дотор шийдвэрлэж хариу өгнө.";
const law: FreeItem["law"] = [{ quote: "гуч хоногийн дотор шийдвэрлэж", paragraph: "16.1", ref: { articleId: "L294-16", lawTitle: "Иргэдээс гаргасан өргөдөл, гомдлыг шийдвэрлэх тухай хууль", articleNumber: "16", articleTitle: "Хугацаа", paragraphs: [{ num: "16.1", text: TEXT, notes: [] }], sourceUrl: "u" } }];
const item = (id: string, text: string, l: FreeItem["law"] = []): FreeItem => ({ id, text, basis: l.length ? "" : text, law: l });
const doc = (o: Partial<FreeDoc> = {}): FreeDoc => ({
  form: "letter",
  title: "ГОМДОЛ",
  subject: "Өргөдөлд хариу өгөөгүй тухай",
  addressee: "",
  roles: { a: "Гомдол гаргагч", b: "" },
  signers: [],
  sections: [{ heading: "", items: [item("P1", "Гомдол гаргагч би өргөдөл өгсөн боловч хариу аваагүй."), item("P2", "Миний өргөдөлд энэ хугацаанд хариу өгөөгүй байна.", law), item("P3", "Иймд хариу өгөхийг шаардаж байна.", law)] }],
  attachments: ["Өргөдлийн хуулбар"],
  ...o,
});
const input = (kind: string, name?: string): DraftInput => ({ v: 1, type: "free", answers: { doc: kind }, ...(name ? { name } : {}), situation: "Өргөдөл өгсөн, хариу ирээгүй." });
const model = (kind: string, d: FreeDoc) => buildContract(input(kind), { version: 1, clauses: [], doc: d });

describe("хуучин дурын бичгийн харагдац", () => {
  it("захидалд хуулийн нэр, дугаар, ишлэлийг код бичнэ; нэг заалтыг нэг л удаа", () => {
    const m = model("Гомдол", doc());
    const t = contractText(m);
    expect(t).toContain("Иргэдээс гаргасан өргөдөл, гомдлыг шийдвэрлэх тухай хуулийн 16 дугаар зүйлийн 16.1-д «");
    expect(t).toContain("гуч хоногийн дотор шийдвэрлэж хариу өгнө» гэж заасан. Миний өргөдөлд");
    expect(t.split("гэж заасан.")).toHaveLength(2);
    expect(m.signatures).toHaveLength(1);
    expect(m.head!.to).toMatch(/^_+$/);
    expect(renderToStaticMarkup(createElement(ContractDocument, { m }))).toContain("Өргөдлийн хуулбар");
    expect(contractPdf(m, "2026.12.29").fileName).toBe("Gomdol-2026-12-29.pdf");
  });
  it("гэрээнд дугаартай заалт, хаалтын бүлэг, бүх талын гарын үсэг", () => {
    const m = model("Гэрээ", doc({ form: "contract", title: "БАТЛАН ДААЛТЫН ГЭРЭЭ", roles: { a: "Батлан даагч", b: "Үүрэг гүйцэтгүүлэгч" }, signers: ["Үүрэг гүйцэтгэгч"], sections: [{ heading: "Гэрээний зүйл", items: [item("P1", "Батлан даагч үүргийг хамтран хариуцна.")] }], attachments: [] }));
    expect(m.sections.map((s) => s.no)).toEqual(["НЭГ", "ХОЁР"]);
    expect(m.sections[1]!.heading).toBe("Бусад зүйл");
    expect(m.signatures.map((s) => s.role)).toEqual(["Батлан даагч", "Үүрэг гүйцэтгүүлэгч", "Үүрэг гүйцэтгэгч"]);
    expect(contractText(m)).toContain("талуудын тоогоор");
    expect(m.head).toBeUndefined();
  });
});

describe("засахад шинэ төрөлд шилжинэ", () => {
  it("жагсаалтын нэр, бичгийн төрлөөр нь; хүний өөрийн үг бичигт хэвээр", () => {
    expect(typeOfFree("Гэрээ", "Машин түрээслэх гэрээ")).toBe("carrent");
    expect(typeOfFree("Гэрээ", "Тэмээ хөлслөх")).toBe("general");
    for (const k of FREE_KINDS) expect(typeOfFree(k.label, undefined)).not.toBe("free");
    expect(fromFree(input("Гомдол", "Татварын акт"))).toEqual({ v: 1, type: "complaint", answers: {}, name: "Татварын акт", situation: "Өргөдөл өгсөн, хариу ирээгүй." });
    // Бэлэн асуулттай гэрээнд бүтэн тайлбар нь нэмэлт заалт болж орохгүй
    expect(fromFree(input("Гэрээ", "Бэлэглэх гэрээ"))).toMatchObject({ type: "gift", situation: "" });
  });
});
