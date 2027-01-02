import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import { LETTER_GIVEN } from "@/lib/bichuuleh/papers/kinds/form";
import { addMonths } from "@/lib/bichuuleh/text";

/**
 * Шаардсан тухай өгүүлбэрийг бичих эсэх (`Kind.later`-тай огнооны асуулт `on`). Шаардсан нь шаардах бичиг өөрөө бол багц
 * түүнийг тусад нь бичдэг (`givenFact`) тул давтахгүй; бичгээс өмнө өөр өдөр шаардсан бол хоёуланг нь бичнэ.
 */
export const toldBefore = (c: Ctx, on: string): boolean => !c.yes(LETTER_GIVEN) || (!!c.get(on) && c.get(on) !== c.details.extra.givenOn);

/** Улаанбаатарын өнөөдөр (ISO). Цаг урагшаа л явдаг тул «өнгөрсөн» гэж нэг тэнцсэн өдөр хожим буруу болохгүй */
const today = (): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date());
/** `day` өдрөөс хойш `months` сар өнгөрсөн эсэх (IH-72.1, 73.1); хоосон өдрийг шалгахгүй */
export const passed = (day: string | undefined, months: number): boolean => !day || addMonths(day, months) < today();
