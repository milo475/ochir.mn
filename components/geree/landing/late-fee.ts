import { tg } from "@/data/prices";

/**
 * Жишээ гэрээний алдангийн тоо — ганц эх сурвалж: эхний зураг (FinePrint) ба «Гэрээний нэг заалт ингэж
 * засагдана» (ClauseFix) хоёулаа эндээс уншина. Хуулийн хязгаар: Иргэний хууль 232.6.
 */
export const SAMPLE_RENT_MNT = 1_200_000;
export const SAMPLE_LATE_DAYS = 30;
/** Хоног тутмын алдангийн хувь: гэрээнд бичсэн нь, хуулийн дээд хязгаар нь */
export const CONTRACT_PERCENT = 1;
export const LEGAL_PERCENT = 0.5;

/** 0.5 → «0,5» */
export const percentText = (p: number) => String(p).replace(".", ",");

/** Жишээ түрээсийг SAMPLE_LATE_DAYS хоног хоцроосон үеийн алданги */
export const lateFee = (percentPerDay: number) => tg(Math.round((SAMPLE_RENT_MNT * percentPerDay * SAMPLE_LATE_DAYS) / 100));
