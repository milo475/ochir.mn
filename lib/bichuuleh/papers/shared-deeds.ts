import { rows } from "@/lib/bichuuleh/contracts/common";
import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import type { Said } from "@/lib/bichuuleh/kit/words";
import { LINE } from "@/lib/bichuuleh/text";

/** Хүний бичсэн мөр өгүүлбэрийн дунд, төгсгөлд орох тул сүүлийн цэг, таслалыг нь авна («..» гарахгүй) */
export const bare = (s: string) => s.replace(/[\s.,;:]+$/u, "") || LINE;
export const said = (c: Ctx, key: string) => bare(c.field(key));
/** Олон мөрөөр бичсэнийг нэг өгүүлбэрт цувуулна */
export const saidAll = (c: Ctx, key: string, blank: string[] = [LINE]) => rows(c, key, blank).map(bare).join("; ");

/** Хоёр хүн хамт гаргасан бичигт: «Бид» (kit/words.ts-ийн ME-ийн олон тоо) */
export const WE: Said = { n: "бид", g: "бидний", d: "бидэнд", acc: "биднийг", abl: "биднээс", ins: "биднээр", com: "бидэнтэй", N: "Бид", G: "Бидний", D: "Бидэнд", Acc: "Биднийг", Abl: "Биднээс", Com: "Бидэнтэй" };
