import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import { UploadForm } from "@/components/geree/UploadForm";
import { DOOR_CHOICES, restOf } from "@/lib/home/choices";
import { complaintParam, contractTypeParam, complaintTypeParam } from "@/lib/home/type-param";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { CONTRACT_TYPES } from "@/lib/geree/types";
import { COMPLAINT_TYPES } from "@/lib/gomdol/types";

const home = renderToStaticMarkup(await HomePage());
const hero = home.slice(0, home.indexOf('id="songolt"'));
const TYPES: Record<string, readonly string[]> = { "/geree": CONTRACT_TYPES, "/margaan": COMPLAINT_TYPES, "/gomdol": COMPLAINT_TYPES };

describe("нүүр: дүрстэй сонголт (2026-12-24)", () => {
  it.each(Object.keys(TYPES))("%s: зургаан товч маягтын төрлийг шууд сонгоно, бүгд дүрстэй", (door) => {
    const links = [...home.matchAll(new RegExp(`<a[^>]*href="${door}\\?type=([a-z]+)"[^>]*>(.*?)</a>`, "gs"))];
    expect(links).toHaveLength(6);
    expect(new Set(links.map((m) => m[1])).size).toBe(6);
    for (const [, type, inner] of links) {
      expect(TYPES[door]).toContain(type);
      expect(inner).toContain("<svg");
      expect(inner!.replace(/<[^>]+>/g, "").trim()).not.toBe("");
    }
  });

  it.each(Object.keys(TYPES))("%s: товчгүй үлдсэн төрлийг ч нэрлэнэ — юу хийж чаддаг нь бүрэн харагдана", (door) => {
    const d = door as keyof typeof DOOR_CHOICES;
    const shown = DOOR_CHOICES[d].map((c) => c.type as string);
    const rest = TYPES[door]!.filter((t) => t !== "other" && !shown.includes(t));
    expect(restOf(d)).toHaveLength(rest.length);
    for (const label of restOf(d)) expect(home).toContain(label);
  });
});

describe("нүүр: утасны эхний дэлгэц", () => {
  it("зураг, хоёр үйлчилгээний холбоосыг утсанд нуухгүй", () => {
    const at = (s: string) => {
      const i = hero.indexOf(s);
      expect(i, s).toBeGreaterThan(-1);
      // Тухайн элементийг агуулсан, хаагдаагүй div/figure-үүдийн ангиуд
      const open: string[] = [];
      for (const m of hero.slice(0, i).matchAll(/<(\/?)(div|figure|section)([^>]*)>/g)) {
        if (m[1]) open.pop();
        else open.push(m[3]!);
      }
      return open.join(" ");
    };
    expect(at("<img")).not.toMatch(/(?<![-\w])hidden(?![-\w])/);
    for (const b of ['href="/geree"', 'href="#gomdol-bichih"', 'href="tel:']) expect(at(b)).not.toMatch(/(?<![-\w])hidden(?![-\w])/);
  });
});

describe("?type= — нүүрнээс сонгосон төрөл", () => {
  it("зөвхөн тухайн маягтад байгаа төрлийг авна", () => {
    expect(contractTypeParam("rental")).toBe("rental");
    expect(complaintTypeParam("shop")).toBe("shop");
    expect(complaintTypeParam("purchase")).toBe("purchase");
    for (const bad of [undefined, "", "xxx", "<script>", ["rental", "loan"]]) {
      expect(contractTypeParam(bad)).toBeNull();
      expect(complaintTypeParam(bad)).toBeNull();
      expect(complaintParam({ type: bad })).toBeNull();
    }
  });
  it("«Гомдол бичих»: том товч, эсвэл жагсаалт, өөрийнх нь үгээр сонгосон асуудал; утас, регистртэй нэрийг авахгүй", () => {
    expect(complaintParam({ type: "shop" })).toEqual({ card: "shop" });
    expect(complaintParam({ type: "other" })).toBeNull();
    expect(complaintParam({ type: "shop", name: "  Гэмтэлтэй,   чанаргүй бараа " })).toEqual({ name: "Гэмтэлтэй, чанаргүй бараа" });
    expect(complaintParam({ type: "shop", name: "Болд 99112233" })).toEqual({ card: "shop" });
  });

  it("гэрээ шалгах маягт сонгосон төрөлтэй нээгдэнэ", () => {
    const form = (initialType: "loan" | null) =>
      renderToStaticMarkup(createElement(UploadForm, { pricing: DEFAULT_PRICING, ask: true, initialType }));
    expect(form("loan")).toContain("Гэрээний төрлөө солих");
    expect(form("loan")).not.toContain("check-name");
    expect(form("loan")).toContain("Зээлдэгч");
    expect(form(null)).toContain("check-name");
    expect(form(null)).not.toContain('aria-pressed="true"');
  });
});
