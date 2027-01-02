import type { Topic } from "@/lib/geree/check/types";

/** Машин, тоног төхөөрөмж, бизнес түрээслэх, үнэгүй ашиглуулах, хадгалуулах, бизнес худалдах гэрээнд нийтлэг хэсгүүд */

/** 1200000 → «1 200 000» */
export const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Хөлсөнд тооцуулах эрхийг хязгаарлаж болохгүй (292.5). Бизнесийн түрээсэд мөн үйлчилнэ (318.5) */
export const SETOFF: Topic = {
  id: "setoff",
  label: "Түрээсээс зардлаа хасуулах",
  find: "The clause says that the lessee may not deduct or set off its own claims (for example repair costs or damage) from the rent. A clause that only says who pays for repairs does not belong here.",
  law: ["292.5"],
  also: "хасуулах тооцуулах суутгах",
  rules: [
    {
      id: "banned",
      level: "limit",
      when: () => true,
      title: "Зардлаа түрээсэд тооцуулахыг хориглосон байна",
      explain: "Түрээслэгч гэрээтэй холбоотой өөрийн шаардлагыг, жишээ нь засварт гаргасан зардлаа, түрээсийн төлбөрт тооцуулах эрхтэй. Энэ эрхийг хязгаарласан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Энэ заалтыг хасуулаарай.",
      text: (_, c) => `${c.A.N} гэрээтэй холбоотой өөрийн шаардлагыг түрээсийн төлбөрт тооцуулж болно.`,
      law: ["292.5"],
    },
  ],
};

/** Түрээсийн хугацаанд өмчлөгч солигдох (297.1). Бизнесийн түрээсэд мөн үйлчилнэ (318.5) */
export const sold = (o: { label: string; find: string; title: string; extra: string; text: string }): Topic => ({
  id: "sold",
  label: o.label,
  find: o.find,
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Гэрээ",
      ask: "what happens to this contract",
      options: [
        { id: "ends", label: "Дуусгавар болно", ask: "it ends or may be ended, or the thing must be given back" },
        { id: "stays", label: "Хэвээр үлдэнэ", ask: "it goes on with the new owner" },
      ],
    },
  ],
  note: "Түрээсэлсэн зүйлийн өмчлөгч солигдоход түрээслүүлэгчийн бүх эрх, үүрэг шинэ өмчлөгчид шилжинэ гэж хуульд заасан.",
  law: ["297.1"],
  also: "зарах худалдах шинэ эзэн өмчлөгч",
  rules: [
    {
      id: "ends",
      level: "care",
      when: (f, c) => c.me === "a" && f.is("how", "ends"),
      title: o.title,
      explain: `Хуулиар бол өмчлөгч солигдоход түрээслүүлэгчийн бүх эрх, үүрэг шинэ эзэнд шилжиж, гэрээ үргэлжилдэг. ${o.extra}`,
      advice: "Энэ заалтыг хасуулах, эсвэл хангалттай хугацааны өмнө мэдэгдэж, ашиглаагүй хугацааны төлбөрийг буцаахаар засуулаарай.",
      text: o.text,
      law: ["297.1"],
    },
  ],
});
