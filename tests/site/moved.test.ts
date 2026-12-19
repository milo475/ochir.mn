import { describe, expect, it } from "vitest";
import { movedTo } from "@/lib/moved";
import { DELIVERY_SITE_URL } from "@/lib/site";

const D = "https://web-production-d50ea6e0.up.railway.app";

describe("movedTo — хасагдсан хуудсуудын шилжүүлэлт (12/19)", () => {
  it("хүргэлтийн сайтын хаяг нэг тогтмол, төгсгөлийн / -гүй", () => {
    expect(DELIVERY_SITE_URL).toBe(D);
  });

  it.each(["/services/delivery", "/services/fleet", "/services/subscription", "/pricing", "/order", "/order/success"])(
    "%s → хүргэлтийн сайтын яг тэр зам, 307 (түр)",
    (path) => {
      expect(movedTo(path, "")).toEqual({ url: `${D}${path}`, status: 307 });
    },
  );

  it("query алдагдахгүй (FB пост, AI туслахын линк)", () => {
    expect(movedTo("/order", "?service=subscription&plan=x")).toEqual({
      url: `${D}/order?service=subscription&plan=x`,
      status: 307,
    });
  });

  it("/services/huvi-hund → нүүр, 308 (байнгын), query-тэй", () => {
    expect(movedTo("/services/huvi-hund", "?a=1")).toEqual({ url: "/?a=1", status: 308 });
    expect(movedTo("/services/huvi-hund", "")).toEqual({ url: "/", status: 308 });
  });

  it.each([
    "/",
    "/geree",
    "/gomdol",
    "/margaan",
    "/services/geree",
    "/services/gomdol",
    "/services/web",
    "/services/system",
    "/services/automation",
    "/services/deliveryx",
    "/services/delivery/opengraph-image",
    "/orders",
    "/faq",
  ])("%s шилжихгүй", (path) => {
    expect(movedTo(path, "?q=1")).toBeNull();
  });
});

describe("middleware — шилжүүлэлтийн дараалал", async () => {
  const { NextRequest } = await import("next/server");
  const { middleware } = await import("@/middleware");
  const req = (url: string, init: { method?: string; host?: string } = {}) =>
    new NextRequest(url, { method: init.method ?? "GET", headers: init.host ? { host: init.host } : {} });

  it("хүргэлтийн зам → 307, Location = хүргэлтийн сайт + зам + query", () => {
    const r = middleware(req("https://ochirservice.com/services/delivery?x=1"));
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe(`${D}/services/delivery?x=1`);
  });

  it("www-ээр орвол эхлээд үндсэн домэйн руу (дараагийн хүсэлтэд хүргэлтийн сайт руу)", () => {
    const r = middleware(req("https://www.ochirservice.com/services/delivery", { host: "www.ochirservice.com" }));
    expect(r.status).toBe(308);
    expect(r.headers.get("location")).toBe("https://ochirservice.com/services/delivery");
  });

  it("/services/huvi-hund → 308 нүүр рүү; Location заавал бүтэн URL (Next-ийн middleware adapter харьцангуйг `new URL`-ээр уншиж 500 өгдөг)", () => {
    const r = middleware(req("https://ochirservice.com/services/huvi-hund?a=1"));
    expect(r.status).toBe(308);
    const loc = r.headers.get("location")!;
    expect(() => new URL(loc)).not.toThrow();
    expect(loc).toBe("https://ochirservice.com/?a=1");
  });

  it("GET/HEAD-ээс бусад хүсэлтийг хөндөхгүй", () => {
    const r = middleware(req("https://ochirservice.com/order", { method: "POST" }));
    expect(r.headers.get("location")).toBeNull();
    expect(r.headers.get("x-middleware-next")).toBe("1");
  });

  it("нүүр, гэрээ шалгах хэвийн", () => {
    for (const p of ["/", "/geree", "/services/web"]) {
      const r = middleware(req(`https://ochirservice.com${p}`));
      expect(r.headers.get("location")).toBeNull();
    }
  });
});
