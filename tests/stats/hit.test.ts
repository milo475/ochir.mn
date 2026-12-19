import { describe, expect, it } from "vitest";
import { createLimiter, handleHit, isBot } from "@/lib/stats/hit";
import { memoryStats } from "@/lib/stats/stats";

const UA = "Mozilla/5.0 (iPhone)";
const NOW = new Date("2026-12-20T03:00:00Z");
const setup = () => ({ stats: memoryStats(), limiter: createLimiter(60, 60_000) });
const all = (d: ReturnType<typeof setup>) => d.stats.range("2000-01-01", "2100-01-01");

describe("/api/hit — handleHit", () => {
  it("зөвшөөрөгдсөн хуудас нээсэн → тухайн өдөрт 1", async () => {
    const d = setup();
    expect(await handleHit({ body: '{"k":"view:/gomdol"}', ua: UA, ip: "1.1.1.1", now: NOW }, d)).toBe(true);
    expect(await all(d)).toEqual([{ day: "2026-12-20", key: "view:/gomdol", count: 1 }]);
  });

  it("хуурамч түлхүүр, JSON биш, хэт урт body тоологдохгүй", async () => {
    const d = setup();
    for (const body of ['{"k":"gomdol:paid"}', '{"k":"view:/admin"}', "not json", `{"k":"view:/gomdol","x":"${"a".repeat(180)}"}`]) {
      expect(await handleHit({ body, ua: UA, ip: "1.1.1.1", now: NOW }, d)).toBe(false);
    }
    expect(await all(d)).toEqual([]);
  });

  it("robot эсвэл User-Agent-гүй хүсэлт тоологдохгүй", async () => {
    const d = setup();
    expect(await handleHit({ body: '{"k":"view:/"}', ua: "Googlebot/2.1", ip: "1.1.1.1", now: NOW }, d)).toBe(false);
    expect(await handleHit({ body: '{"k":"view:/"}', ua: null, ip: "1.1.1.1", now: NOW }, d)).toBe(false);
    expect(isBot("Mozilla/5.0 (compatible; bingbot/2.0)")).toBe(true);
    expect(isBot(UA)).toBe(false);
  });

  it("нэг IP-ээс минутад 60-аас их бол тоолохгүй; өөр IP, дараагийн минут тоологдоно", async () => {
    const d = setup();
    const hit = (ip: string, now: Date) => handleHit({ body: '{"k":"view:/gomdol"}', ua: UA, ip, now }, d);
    for (let i = 0; i < 60; i++) expect(await hit("2.2.2.2", NOW)).toBe(true);
    expect(await hit("2.2.2.2", NOW)).toBe(false);
    expect(await hit("3.3.3.3", NOW)).toBe(true);
    expect(await hit("2.2.2.2", new Date(NOW.getTime() + 60_001))).toBe(true);
  });

  it("IP мэдэгдэхгүй ч тоолно", async () => {
    const d = setup();
    expect(await handleHit({ body: '{"k":"margaan:start"}', ua: UA, ip: null, now: NOW }, d)).toBe(true);
  });
});
