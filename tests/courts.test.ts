import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { ADMIN_APPEAL_COURT, AIMAGS, APPEAL_LAW, COURT_LAW, DISTRICTS, FAMILY_APPEAL_COURT, PLACES, SOUM_COURTS, adminCourt, civilAppealCourt, civilCourt, familyCourt, simpleCourt, soumOption } from "@/lib/courts";
import { UB_DISTRICTS, courtsFor } from "@/lib/gomdol/v2/courts";
import cited from "@/lib/laws/cited.json";

/** Шүүх бүрийн нэр, харьяалах сумд нь хуулийн албан бичвэрт үгчлэн байгаа эсэх */
const law = (() => {
  const refs = (cited as unknown as { refs: Record<string, [string, string][][]> }).refs;
  const parts = [APPEAL_LAW, COURT_LAW].map((r) => refs[r]?.[0]?.map(([, t]) => t).join(" "));
  if (parts.every(Boolean)) return parts.join(" ");
  const file = "node_modules/.cache/legalinfo/17140721145671.html.gz";
  return existsSync(file) ? gunzipSync(readFileSync(file)).toString("utf8").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ") : "";
})();

describe("шүүхийн жагсаалт", () => {
  it("21 аймаг, 9 дүүрэг; газрын нэр давхардахгүй", () => {
    expect([AIMAGS.length, DISTRICTS.length, new Set(PLACES).size]).toEqual([21, 9, 30]);
    expect([...UB_DISTRICTS].sort()).toEqual([...DISTRICTS].sort());
  });

  it("шүүх бүрийн нэр хуулийн хүснэгтэд үгчлэн байна", () => {
    expect(law.length).toBeGreaterThan(5000);
    const names = PLACES.flatMap((p) => [civilCourt(p), familyCourt(p), adminCourt(p), civilAppealCourt(p), simpleCourt(p) ?? civilCourt(p)]);
    for (const n of new Set([...names, ADMIN_APPEAL_COURT, FAMILY_APPEAL_COURT, ...Object.values(SOUM_COURTS).flatMap((x) => x.map((y) => y.name))])) expect(law, n).toContain(n);
  });

  it("сум дундын шүүх: хуульд бичсэн бүх сум, тухайн шүүхдээ", () => {
    for (const [aimag, list] of Object.entries(SOUM_COURTS))
      for (const x of list) {
        const row = new RegExp(`${x.name} ${aimag} аймаг, ${x.soum} сум ${aimag} аймгийн ([^0-9]+?) сумд`, "u").exec(law);
        expect(row, x.name).not.toBeNull();
        expect(row![1]!.split(",").map((s) => s.trim()).sort(), x.name).toEqual([...x.soums].sort());
        expect(civilCourt(`${aimag} аймаг`, soumOption(x.soums))).toBe(x.name);
      }
  });

  it("гомдлын хэсгийн жагсаалттай таарна", () => {
    for (const d of UB_DISTRICTS) expect(courtsFor(d)).toEqual({ civil: civilCourt(`${d} дүүрэг`), simplified: simpleCourt(`${d} дүүрэг`) });
  });

  it("ижил нэртэй дүүрэг, аймаг андуурагдахгүй", () => {
    expect(civilCourt("Сүхбаатар дүүрэг")).toContain("Чингэлтэй");
    expect(civilCourt("Сүхбаатар аймаг")).toBe("Сүхбаатар аймаг дахь сум дундын анхан шатны шүүх");
    expect(familyCourt("Багануур дүүрэг")).toBe("Багануур дүүргийн Иргэний хэргийн анхан шатны шүүх");
    expect(familyCourt("Хан-Уул дүүрэг")).toBe("Нийслэл дэх Гэр бүл, хүүхдийн хэргийн анхан шатны шүүх");
  });
});
