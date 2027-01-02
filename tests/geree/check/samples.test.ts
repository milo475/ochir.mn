import { describe, expect, it } from "vitest";
import { CHECK_DEFS } from "@/lib/geree/check";
import { cleanValue } from "@/lib/geree/check/facts";
import { topicsOf } from "@/lib/geree/check/report";
import { SAMPLES } from "./samples";
import { rawOf, readingOf, reportOf } from "./samples/kit";

/** Жишээ гэрээ бүрийг зөв уншсан хариугаар нь дүрмээс гарах анхааруулга яг хүлээсэн хэвээрээ эсэх */
describe.each(SAMPLES.map((s, i) => [`${s.key} ${i + 1}`, s] as const))("жишээ гэрээ: %s", (_, s) => {
  const raw = rawOf(s);
  const reading = readingOf(s, raw);
  it("ишлэл, тоо бүр гэрээнд байгаа", () => {
    const topics = new Map(topicsOf(CHECK_DEFS.find((d) => d.key === s.key)!).map((t) => [t.id, t]));
    for (const c of raw.clauses) for (const v of c.values) expect(cleanValue(topics.get(c.topic)!.fields!.find((f) => f.id === v.field)!, v.value), `${c.topic}.${v.field}: ${v.value}`).toBe(v.value);
    expect(reading.clauses).toHaveLength(s.clauses.length);
    for (const c of reading.clauses) for (const [k, v] of Object.entries(c.values)) expect(v.sure, `${c.topic}.${k}: «${c.quote}»`).toBe(true);
    expect(reading.roles).toEqual(s.roles);
  });
  it.each(["a", "b"] as const)("«%s» талаас харсан анхааруулга", (side) => {
    const r = reportOf(s, side, reading);
    expect([...new Set(r.items.map((x) => x.id))].sort()).toEqual([...s.items[side]].sort());
    expect(r.lacks.map((x) => x.topic).sort()).toEqual([...s.lacks[side]].sort());
  });
});

it("багц бүр жишээтэй", () => {
  const has = new Set(SAMPLES.map((s) => s.key));
  expect(CHECK_DEFS.filter((d) => d.key !== "other" && !has.has(d.key)).map((d) => d.key)).toEqual([]);
});
