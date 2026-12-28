import { instagramDmUrl, instagramUrl, messengerUrl } from "@/lib/site";

/**
 * Зочлолтын эх сурвалж, төхөөрөмж, холбогдсон товч — зөвхөн ангилал. Бүтэн хаяг, User-Agent-ийг хаана ч хадгалахгүй.
 */
export const STAT_SOURCES = ["facebook", "instagram", "messenger", "google", "search", "ai", "tiktok", "youtube", "other", "direct"] as const;
export type StatSource = (typeof STAT_SOURCES)[number];
export const STAT_DEVICES = ["mobile", "desktop", "tablet"] as const;
export type StatDevice = (typeof STAT_DEVICES)[number];
export const CONTACT_KINDS = ["messenger", "instagram", "phone"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

const HOSTS: [RegExp, StatSource][] = [
  // Gemini нь Google-ийн домэйн дээр тул AI эхэнд
  [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/, "ai"],
  [/(^|\.)(messenger\.com|m\.me)$/, "messenger"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)(instagram\.com|ig\.me)$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  // Google-ийн хайлтын апп: android-app://com.google.android.googlequicksearchbox
  [/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/, "google"],
  [/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|ecosia\.org|baidu\.com)$/, "search"],
];
const UTM: Record<string, StatSource> = { facebook: "facebook", fb: "facebook", instagram: "instagram", ig: "instagram", messenger: "messenger", google: "google", tiktok: "tiktok", youtube: "youtube", chatgpt: "ai", "chatgpt.com": "ai" };

const hostOf = (url: string): string | null => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
};

/** Хөтөч дээр: зарын тэмдэглэгээ (utm_source) → өмнөх хуудас → Facebook-ийн fbclid */
export function sourceOf(referrer: string, search: string): StatSource {
  const q = new URLSearchParams(search);
  const utm = UTM[q.get("utm_source")?.trim().toLowerCase() ?? ""];
  if (utm) return utm;
  const host = hostOf(referrer);
  const known = host && HOSTS.find(([re]) => re.test(host))?.[1];
  if (known) return known;
  if (q.has("fbclid")) return "facebook";
  return host ? "other" : "direct";
}

/** Facebook, Instagram, Messenger апп өмнөх хуудсаа ихэвчлэн илгээдэггүй — апп доторх хөтчийг нь User-Agent-аас таньна */
export function refineSource(s: StatSource, ua: string): StatSource {
  if (s !== "direct") return s;
  if (/\bInstagram\b/.test(ua)) return "instagram";
  if (/Messenger|Orca-Android|com\.facebook\.orca/i.test(ua)) return "messenger";
  return /\b(?:FBAN|FBAV|FB_IAB)\b/.test(ua) ? "facebook" : s;
}

export function deviceOf(ua: string): StatDevice {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  return /Mobi|iPhone|iPod|Android/i.test(ua) ? "mobile" : "desktop";
}

const CONTACT_HOSTS: Record<string, ContactKind> = { [hostOf(messengerUrl)!]: "messenger", [hostOf(instagramUrl)!]: "instagram", [hostOf(instagramDmUrl)!]: "instagram" };

/** Дарсан холбоос манай чат эсвэл утас мөн үү */
export function contactOf(href: string): ContactKind | null {
  return href.startsWith("tel:") ? "phone" : (CONTACT_HOSTS[hostOf(href) ?? ""] ?? null);
}
