/**
 * Сонголтын жагсаалт (гэрээ бичүүлэх, гэрээ шалгах, гомдол): хайлт, хүний өөрөө бичсэн нэрийг цэвэрлэх, шалгах.
 * Хөтөч, сервер хоёул хэрэглэнэ.
 */
export interface PickOption {
  label: string;
  /** Хайлтад: өөрөөр хэлдэг үгс */
  also?: string;
  /** Одоо сонгох боломжгүй бол шалтгаан нь, товч нэрийн доор харагдана */
  off?: string;
}

const LATIN: Record<string, string> = {
  а: "a", б: "b", в: "u", г: "g", д: "d", е: "e", ё: "yu", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "u", ө: "u", п: "p", р: "r",
  с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ь: "", ы: "i", э: "e", ю: "yu", я: "ya",
};
/** Кирилл, латин бичвэрийг нэг хэлбэрт: «түрээслэх», «tureesleh» ижил болно */
export const loose = (s: string): string =>
  [...s.toLocaleLowerCase("mn")]
    .map((c) => LATIN[c] ?? c)
    .join("")
    .replace(/kh/g, "h")
    .replace(/[ov]/g, "u")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const COMMON = new Set(["гэрээ", "гэрээний", "гэрээг", "бичиг", "бичих", "бичүүлэх", "хийх", "хэрэгтэй", "байна"].map(loose));
/** Залгавар өөр байсан ч олно: «байрны» → «байр» */
const stem = (w: string) => (w.length > 4 ? w.slice(0, 4) : w);

const wordsOf = (s: string) => loose(s).split(" ").filter(Boolean);

/** Хүний бичсэн бүх утга бүхий үг нь агуулагдсан сонголтууд. Зөвхөн «гэрээ» гэвэл бүгд */
export function matches(query: string, text: string): boolean {
  const words = wordsOf(query);
  const real = words.filter((w) => !COMMON.has(w));
  const at = ` ${loose(text)}`;
  return words.length > 0 && (real.length ? real : words).every((w) => at.includes(` ${stem(w)}`));
}

/** Хүний бичсэн утга бүхий үгсээс хэд нь тухайн бичвэрт байгаа вэ: урт өгүүлбэрт ойролцоо сонголт олоход */
export function overlap(query: string, text: string): number {
  const at = ` ${loose(text)}`;
  return new Set(wordsOf(query).filter((w) => w.length > 2 && !COMMON.has(w)).map(stem).filter((w) => at.includes(` ${w}`))).size;
}

/** Регистр (УБ90010112), утас, данс (9–12 орон), и-мэйл — серверт, AI-д явуулах ёсгүй */
export const PRIVATE = [/(?<![\p{L}\p{N}])[А-ЯЁӨҮ]{2}\s?\d{8}(?!\d)/iu, /(?<!\d)[5-9]\d{3}[\s-]?\d{4}(?![\d\s]*(?:төг|₮))(?!\d)/iu, /(?<!\d)\d{9,12}(?!\d)(?!\s*(?:төг|₮))/iu, /\S+@\S+\.\S+/u];

/** Өөрөө бичсэн нэр. Хоосон байж болно */
export const NAME_MAX = 120;
export const cleanName = (s: string): string => s.replace(/\s+/g, " ").trim();
export const nameError = (s: string): string | null =>
  cleanName(s).length > NAME_MAX ? `Нэрийг ${NAME_MAX} тэмдэгтэд багтаагаарай. Дэлгэрэнгүйг дараагийн алхамд бичнэ.` : PRIVATE.some((r) => r.test(s)) ? "Энд регистр, утас, данс, и-мэйл бичихгүй. Зөвхөн нэрийг нь бичээрэй." : null;
