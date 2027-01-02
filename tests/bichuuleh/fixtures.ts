// Серверийнх шиг бүх төрлийг бүртгэнэ (хөтөч бүлгээр нь татдаг: lib/bichuuleh/load.ts)
import "@/lib/bichuuleh/registry";
import { draftInputZ } from "@/lib/bichuuleh/input";
import type { DraftInput, DraftType } from "@/lib/bichuuleh/types";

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
export const RENTAL_ANSWERS: Record<string, string> = {
  side: "Байраа хөлслүүлж байна",
  purpose: "Амьдарна",
  owner: "Тийм",
  part: "Бүтэн байр",
  furniture: "Тийм",
  start: "2027-01-15",
  term: "Тодорхой хугацаагаар",
  months: "12",
  rent: "1 200 000",
  pay: "Сар бүр, өөр тогтсон өдөр",
  payDay: "10",
  bills: "Бүгдийг хөлслөгч",
  deposit: "Тийм",
  depositSum: "1 200 000",
  depositDays: "7",
  leave: "Тийм",
  leaveDays: "30",
  penalty: "Тийм",
  penaltyRate: "0,1",
};
export const VEHICLE_ANSWERS: Record<string, string> = {
  side: "Машинаа зарж байна",
  owner: "Тийм",
  pledged: "Үгүй",
  price: "25 000 000",
  pay: "Машинаа аваад, үлдсэнийг дараа төлнө",
  down: "10 000 000",
  parts: "7",
  firstPay: "2027-02-28",
  title: "Үнийг бүрэн төлсний дараа",
  handover: "2027-01-15",
  plate: "Тийм, машинтай хамт",
  costs: "Худалдан авагч",
  defects: "Тийм",
  after: "Худалдагч баталгаа өгнө",
  warrantyDays: "30",
  penalty: "Тийм",
  penaltyRate: "0,1",
};
export const WORK_ANSWERS: Record<string, string> = {
  side: "Ажил хийлгэж байна",
  form: "Тохирсон ажлыг хийж дуусгаад хүлээлгэж өгнө",
  kind: "Байр, барилгын засвар, угсралт",
  materials: "Гүйцэтгэгч худалдаж аваад, баримтаар нь тусад нь төлүүлнэ",
  price: "3 000 000",
  pay: "Урьдчилгаа, ажлын дундуур, дуусахад гэж 3 хувааж",
  advance: "1 000 000",
  middle: "500 000",
  payDays: "3",
  start: "2027-02-01",
  end: "2027-02-28",
  checkDays: "3",
  warranty: "Тийм",
  warrantyMonths: "12",
  sub: "Зөвхөн захиалагч зөвшөөрвөл",
  penalty: "Тийм",
  penaltyRate: "0,1",
};
/** Хуулийн онцлогийг нь тусад нь шалгадаг анхны дөрвөн гэрээ. Бусдыг нь all.test.ts */
export const SAMPLES = { loan: FULL_ANSWERS, rental: RENTAL_ANSWERS, vehicle: VEHICLE_ANSWERS, work: WORK_ANSWERS } satisfies Partial<Record<DraftType, Record<string, string>>>;

export const parse = (answers: Record<string, string>, situation = "", type: DraftType = "loan") => draftInputZ.safeParse({ v: 1, type, answers, situation });
export const make = (answers: Record<string, string>, situation = "", type: DraftType = "loan"): DraftInput => draftInputZ.parse({ v: 1, type, answers, situation });
