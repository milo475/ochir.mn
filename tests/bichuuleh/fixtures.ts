import { draftInputZ } from "@/lib/bichuuleh/input";
import type { DraftInput } from "@/lib/bichuuleh/types";

/** Хамгийн олон заалттай зээл */
export const FULL_ANSWERS: Record<string, string> = {
  side: "Мөнгө зээлдүүлж байна",
  amount: "5 000 000",
  handover: "Дансаар шилжүүлнэ",
  handoverDate: "2027-01-10",
  repay: "Сар бүр хэсэгчлэн",
  months: "3",
  firstPay: "2027-01-31",
  recall: "30 хоног",
  interest: "Тийм",
  regular: "Үгүй",
  rate: "2,5",
  interestFrom: "Мөнгө авсан өдрөөс",
  early: "Болно, тэр өдрийг хүртэлх хүүг л төлнө",
  defer: "Үгүй",
  penalty: "Тийм",
  penaltyRate: "0,1",
};
/** Хамгийн бага хариулт — хүү, алдангигүй, огноонууд хоосон */
export const MIN_ANSWERS: Record<string, string> = {
  side: "Мөнгө зээлж авч байна",
  amount: "300000",
  handover: "Бэлнээр өгнө",
  handoverDate: "Хоосон үлдээх",
  repay: "Нэг дор бүгдийг",
  dueDate: "Хоосон үлдээх",
  callback: "Болохгүй, тохирсон хугацаандаа",
  interest: "Үгүй",
  penalty: "Үгүй",
};
export const parse = (answers: Record<string, string>, situation = "") => draftInputZ.safeParse({ v: 1, type: "loan", answers, situation });
export const make = (answers: Record<string, string>, situation = ""): DraftInput => draftInputZ.parse({ v: 1, type: "loan", answers, situation });
