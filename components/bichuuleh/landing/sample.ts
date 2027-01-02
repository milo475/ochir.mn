import type { Details, DraftInput } from "@/lib/bichuuleh/types";

/**
 * Танилцуулгын жишээ гэрээ — зохиомол хүмүүс. Гэрээг бодит хэрэглэгчийнхтэй ижил код (`buildContract`) гаргана.
 */
export const SAMPLE_INPUT: DraftInput = {
  v: 1,
  type: "loan",
  answers: {
    side: "Мөнгө зээлдүүлж байна",
    amount: "5000000",
    handover: "Дансаар шилжүүлнэ",
    handoverDate: "2027-01-10",
    repay: "Сар бүр хэсэгчлэн",
    months: "5",
    firstPay: "2027-02-10",
    recall: "60 хоног",
    interest: "Үгүй",
    defer: "Үгүй",
    penalty: "Тийм",
    penaltyRate: "0.1",
  },
  situation: "Зээлдэгч цалин нь хоцорвол төлөх өдрөөс өмнө хэлнэ.",
};

export const SAMPLE_DETAILS: Details = {
  place: "Улаанбаатар хот",
  date: "2027-01-10",
  a: { name: "Боржигин овогт Батын Сарангэрэл", rd: "УБ00000000", address: "Сүхбаатар дүүрэг, 1-р хороо, 15-р байр, 42 тоот", phone: "9911-XXXX" },
  b: { name: "Хатагин овогт Доржийн Тэмүүлэн", rd: "УБ00000000", address: "Баянзүрх дүүрэг, 26-р хороо, 8-р байр, 17 тоот", phone: "8800-XXXX" },
  extra: { borrowerAccount: "Хаан банк, 5000XXXXXX", lenderAccount: "Голомт банк, 1100XXXXXX" },
};
