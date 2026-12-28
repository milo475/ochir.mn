const MAX = { min: 3, max: 40, words: 5, digits: 3 } as const;

/**
 * Хайсан үг: жижиг үсгээр, тэмдэггүй. Хүний мэдээлэл байж болох бичвэр (утас, регистр, данс, и-мэйл, урт өгүүлбэр)
 * → null. Хөтөч ийм бичвэрийг огт илгээхгүй (components/faq/FaqBrowser.tsx), сервер ч дахин шалгана (events.ts).
 */
export function cleanSearch(raw: string): string | null {
  if (raw.includes("@") || (raw.match(/\d/g)?.length ?? 0) > MAX.digits) return null;
  const words = raw.toLocaleLowerCase("mn").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const text = words.join(" ");
  return text.length >= MAX.min && text.length <= MAX.max && words.length <= MAX.words ? text : null;
}
