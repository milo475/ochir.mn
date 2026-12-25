import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InAppHint } from "@/components/InAppHint";
import { isInAppBrowser } from "@/lib/in-app";

/** Messenger, Instagram доторх хөтөч (2026-12-25): хөтчөөр нээх заавар зөвхөн тэнд харагдана */

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36";

describe("isInAppBrowser", () => {
  it.each([
    ["Messenger iOS", `${IOS} Mobile/22B83 [FBAN/MessengerForiOS;FBAV/485.0.0.40.109;FBBV/663;FBDV/iPhone14,5]`],
    ["Facebook iOS", `${IOS} Mobile/22B83 [FBAN/FBIOS;FBAV/490.0.0.51.103;FBBV/667]`],
    ["Messenger Android", `${ANDROID} [FB_IAB/Orca-Android;FBAV/485.0.0.70.109;]`],
    ["Facebook Android", `${ANDROID} [FB_IAB/FB4A;FBAV/490.0.0.63.82;]`],
    ["Instagram iOS", `${IOS} Mobile/22B83 Instagram 358.0.0.34.94 (iPhone14,5; iOS 18_1; en_US)`],
    ["Instagram Android", `${ANDROID} Instagram 358.0.0.51.95 Android (34/14; 450dpi)`],
  ])("%s — тийм", (_, ua) => expect(isInAppBrowser(ua)).toBe(true));

  it.each([
    ["Safari iOS", `${IOS} Version/18.1 Mobile/15E148 Safari/604.1`],
    ["Chrome iOS", `${IOS} CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1`],
    ["Chrome Android", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"],
    ["Samsung", "Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36"],
    ["Firefox", "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"],
    ["Facebook-ийн робот", "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"],
    ["хоосон", ""],
  ])("%s — биш", (_, ua) => expect(isInAppBrowser(ua)).toBe(false));
});

describe("заавар", () => {
  it("серверээс хэзээ ч ирэхгүй (hydration зөрөхгүй, энгийн хөтөчид юу ч нэмэгдэхгүй)", () => {
    expect(renderToStaticMarkup(createElement(InAppHint))).toBe("");
  });

  it.each(["app/geree/page.tsx", "app/margaan/page.tsx", "app/gomdol/page.tsx", "app/geree/[token]/print/page.tsx", "components/geree/CheckPage.tsx", "components/gomdol/ComplaintPage.tsx"])(
    "%s — хуудасны дээд талд",
    (f) => {
      const s = readFileSync(f, "utf8");
      const at = s.indexOf("<InAppHint");
      expect(at).toBeGreaterThan(0);
      for (const later of ["<FormIntro", "<h1", "<UploadForm", "<Wizard", "<PagePicker"]) if (s.includes(later)) expect(at).toBeLessThan(s.indexOf(later));
    },
  );
});
