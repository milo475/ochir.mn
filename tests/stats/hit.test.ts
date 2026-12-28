import { describe, expect, it } from "vitest";
import { faqCategories } from "@/data/faq";
import { clientIp, createHitDeps, handleHit, ipKey, isBot } from "@/lib/stats/hit";
import { STAT_PAGES, STAT_SERVICES, memoryStats, type StatKey } from "@/lib/stats/stats";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const NOW = new Date("2026-12-20T03:00:00Z");
const setup = () => createHitDeps(memoryStats(), () => faqCategories(true));
const all = (d: ReturnType<typeof setup>) => d.stats.range("2000-01-01", "2100-01-01");
const CLIENT_KEYS: StatKey[] = [...STAT_PAGES.map((p) => `view:${p}` as StatKey), ...STAT_SERVICES.map((s) => `${s}:start` as StatKey)];
const body = (k: string) => JSON.stringify({ k });

describe("/api/hit — handleHit", () => {
  it("зөвшөөрөгдсөн хуудас нээсэн → тухайн өдөрт 1", async () => {
    const d = setup();
    expect(await handleHit({ body: body("view:/gomdol"), ua: UA, ip: "1.1.1.1", now: NOW }, d)).toBe(true);
    expect(await all(d)).toEqual([{ day: "2026-12-20", key: "view:/gomdol", count: 1 }]);
  });

  it("хуурамч түлхүүр, JSON биш, хэт урт body тоологдохгүй", async () => {
    const d = setup();
    for (const b of [body("gomdol:paid"), body("view:/admin"), "not json", `{"k":"view:/gomdol","x":"${"a".repeat(180)}"}`]) {
      expect(await handleHit({ body: b, ua: UA, ip: "1.1.1.1", now: NOW }, d)).toBe(false);
    }
    expect(await all(d)).toEqual([]);
  });

  it("robot эсвэл User-Agent-гүй хүсэлт тоологдохгүй", async () => {
    const d = setup();
    expect(await handleHit({ body: body("view:/"), ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", ip: "1.1.1.1", now: NOW }, d)).toBe(false);
    expect(await handleHit({ body: body("view:/"), ua: null, ip: "1.1.1.1", now: NOW }, d)).toBe(false);
  });

  it("нэг хаягаас минутад 60-аас их бол тоолохгүй; өөр хаяг, дараагийн минут тоологдоно", async () => {
    const d = setup();
    const hit = (ip: string, now: Date, i: number) => handleHit({ body: body(CLIENT_KEYS[i % CLIENT_KEYS.length]!), ua: UA, ip, now }, d);
    for (let i = 0; i < 60; i++) expect(await hit("2.2.2.2", NOW, i)).toBe(true);
    expect(await hit("2.2.2.2", NOW, 60)).toBe(false);
    expect(await hit("3.3.3.3", NOW, 0)).toBe(true);
    expect(await hit("2.2.2.2", new Date(NOW.getTime() + 60_001), 1)).toBe(true);
  });

  it("нэг хаяг нэг өдөрт нэг түлхүүрийг 30-аас олон тоолуулахгүй; өөр түлхүүр, дараагийн өдөр тоологдоно", async () => {
    const d = setup();
    const hit = (k: string, ip: string, now: Date) => handleHit({ body: body(k), ua: UA, ip, now }, d);
    for (let i = 0; i < 30; i++) expect(await hit("view:/gomdol", "4.4.4.4", new Date(NOW.getTime() + i * 61_000))).toBe(true);
    expect(await hit("view:/gomdol", "4.4.4.4", new Date(NOW.getTime() + 31 * 61_000))).toBe(false);
    expect(await hit("view:/", "4.4.4.4", new Date(NOW.getTime() + 31 * 61_000))).toBe(true);
    expect(await hit("view:/gomdol", "4.4.4.4", new Date(NOW.getTime() + 24 * 3600_000))).toBe(true);
    expect((await all(d)).find((r) => r.day === "2026-12-20" && r.key === "view:/gomdol")?.count).toBe(30);
  });

  it("IPv6 нэг /64 сүлжээний өөр хаягууд нэг хүнд тооцогдоно (хаягаа солиод хязгаарыг тойрохгүй)", async () => {
    const d = setup();
    const hit = (ip: string, i: number) => handleHit({ body: body("view:/margaan"), ua: UA, ip, now: new Date(NOW.getTime() + i * 61_000) }, d);
    for (let i = 0; i < 30; i++) expect(await hit(`2405:5700:304:1c96::${(i + 1).toString(16)}`, i)).toBe(true);
    expect(await hit("2405:5700:304:1c96:abcd:1:2:3", 31)).toBe(false);
    expect(await hit("2405:5700:304:1c97::1", 32)).toBe(true);
  });

  it("IP мэдэгдэхгүй ч тоолно", async () => {
    const d = setup();
    expect(await handleHit({ body: body("margaan:start"), ua: UA, ip: null, now: NOW }, d)).toBe(true);
  });
});

describe("/api/hit — нэг үйлдлийн тоонууд", () => {
  const send = (d: ReturnType<typeof setup>, e: object, ip = "7.7.7.7", now = NOW) => handleHit({ body: JSON.stringify(e), ua: UA, ip, now }, d);

  it("хязгаарт тулахад бүгд хамт хасагдаж, хаягийг өдөрт нэг л тэмдэглэнэ", async () => {
    const d = setup();
    for (let i = 0; i < 40; i++) await send(d, { t: "view", p: "/faq", f: "/" }, "7.7.7.7", new Date(NOW.getTime() + i * 61_000));
    const n = Object.fromEntries((await all(d)).map((r) => [r.key, r.count]));
    expect(n).toEqual({ "view:/faq": 30, "go:/>/faq": 30, "drop:limit": 1 });
  });

  it("өдөрт хадгалах хайлт хязгаартай — санг санаатай дүүргэхгүй", async () => {
    const d = setup();
    const word = (i: number) => `ъъ${String.fromCharCode(0x430 + (i % 32), 0x430 + Math.floor(i / 32))}`;
    for (let i = 0; i < 700; i++) await send(d, { t: "search", q: word(i) }, `10.0.${Math.floor(i / 20)}.1`);
    expect((await all(d)).filter((r) => r.key.startsWith("miss:"))).toHaveLength(500);
  });

  it("DB-ийн алдаа throw хийхгүй", async () => {
    const d = setup();
    d.stats.bumpMany = async () => {
      throw new Error("db down");
    };
    expect(await send(d, { t: "view", p: "/" })).toBe(false);
  });
});

describe("clientIp — зөвхөн Railway-ийн дарж бичдэг X-Real-IP", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("X-Forwarded-For хуурамч байсан ч X-Real-IP-г авна", () => {
    expect(clientIp(h({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.2.3.4, 203.0.113.9" }))).toBe("203.0.113.9");
  });
  it("X-Real-IP байхгүй бол null (хуурамч болж болох X-Forwarded-For, CF-Connecting-IP-д итгэхгүй)", () => {
    expect(clientIp(h({ "x-forwarded-for": "1.2.3.4", "cf-connecting-ip": "5.6.7.8" }))).toBeNull();
  });
});

describe("ipKey", () => {
  it("IPv6 → /64 сүлжээ, IPv4 хэвээр, IPv4-mapped → IPv4, мэдэгдэхгүй → ?", () => {
    expect(ipKey("2405:5700:304:1c96::1")).toBe(ipKey("2405:5700:304:1c96:ffff:1:2:3"));
    expect(ipKey("2405:5700:304:1c96::1")).not.toBe(ipKey("2405:5700:304:1c97::1"));
    expect(ipKey("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(ipKey("203.0.113.9")).toBe("203.0.113.9");
    expect(ipKey(null)).toBe("?");
  });
});

describe("isBot — robot-ыг хасаж, жинхэнэ хөтчийг тоолно", () => {
  it("жинхэнэ хөтөч, апп доторх хөтөч, нэрэндээ «bot» гэсэн утас тоологдоно", () => {
    for (const ua of [
      UA,
      "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0.38.108;FBBV/600000000;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBID/phone;FBLC/mn_MN;FBOP/5]",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 312.0.0.32.112 (iPhone14,5; iOS 18_1; mn_MN; mn; scale=3.00; 1170x2532; 547822129)",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15 Preview",
    ]) {
      expect(isBot(ua), ua).toBe(false);
    }
  });
  it("хайлтын, AI, урьдчилан харах robot, headless хөтөч, скрипт хасагдана", () => {
    for (const ua of [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.69 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
      "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot",
      "TelegramBot (like TwitterBot)",
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
      "curl/8.5.0",
      "python-requests/2.31.0",
      "",
    ]) {
      expect(isBot(ua), ua).toBe(true);
    }
    expect(isBot(null)).toBe(true);
  });
});
