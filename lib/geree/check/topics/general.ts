import { percent } from "@/lib/bichuuleh/text";
import type { Before, CheckCtx, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Ямар ч гэрээнд байдаг сэдвүүд. Төрлийн файл ижил `id`-тай сэдэв бичвэл түүнийх нь хэрэглэгдэнэ (жишээ нь зээлийн алданги).
 * Иргэний хуулийн 202 дугаар зүйл зөвхөн урьдчилан бэлдсэн, бүх хүнд адилхан санал болгодог нөхцөлд хамаардаг тул тайлбарт тэгж хэлнэ.
 */
export const STANDARD = "Та бизнес эрхэлдэггүй, нөгөө тал бүх хүнд адилхан өгдөг бэлэн гэрээгээ санал болгосон бол ийм нөхцөл хуулиар хүчин төгөлдөр бус байж болно.";

/** Анз төлөх тал: «Түрээслэгч»; хоёуланд нь бол нийтлэг үг */
const payer = (f: Facts, c: CheckCtx) => (f.is("who", "both") ? "Үүргээ хоцроосон тал" : f.is("who", "a") ? c.A.N : c.B.N);
const lateText = (who: string) => `${who} үүргээ хугацаанд нь гүйцэтгээгүй бол хоцорсон хоног тутамд гүйцэтгээгүй үүргийнхээ үнийн дүнгийн 0,5 хувийн алданги төлнө. Алдангийн нийт дүн мөн үнийн дүнгийн 50 хувиас хэтрэхгүй.`;
const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const PENALTY: Topic = {
  id: "penalty",
  label: "Алданги, торгууль",
  find: "A penalty, fine or late fee (алданги, торгууль, анз) that a party must pay for being late or for breaking the contract. Make one entry for each amount and each paying party.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that must pay it" },
    {
      id: "form",
      kind: "choice",
      label: "Яаж бодох",
      ask: "how it is counted",
      options: [
        { id: "daily", label: "Хоног тутам", ask: "for every day of delay" },
        { id: "once", label: "Нэг удаа", ask: "one time, whatever the length of the delay" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the percentage of one day (daily) or of the one-time fine; empty if a fixed sum is set instead, and empty if the percentage is set for a week, a month or a year rather than for a day" },
    { id: "sum", kind: "money", label: "Тогтсон дүн", ask: "the fixed amount in төгрөг of one day (daily) or of the one-time fine; empty if a percentage is set instead" },
    {
      id: "base",
      kind: "choice",
      label: "Юунаас бодох",
      ask: "what the percentage is taken from",
      options: [
        { id: "late", label: "Төлөөгүй, хийгээгүй хэсгээс", ask: "only the part that is unpaid or not done" },
        { id: "whole", label: "Гэрээний нийт дүнгээс", ask: "the whole contract price or whole sum, even if part of it is already paid or done" },
      ],
    },
    { id: "cap", kind: "percent", label: "Нийт дээд хэмжээ", ask: "the highest total the penalty may reach, as a percentage" },
  ],
  note: "Алданги хоногт гүйцэтгээгүй үүргийн үнийн дүнгийн 0,5 хувиас, торгууль, алдангийн нийт дүн 50 хувиас хэтрэхгүй байна гэж хуульд заасан. Илт их бол шүүх багасгаж болно.",
  law: ["232.4", "232.6", "232.8"],
  also: "хоцрох хоцорвол хугацаа хэтрэх торгох шийтгэл",
  rules: [
    {
      id: "daily",
      level: "limit",
      when: (f) => f.is("form", "daily") && (f.num("rate") ?? 0) > 0.5,
      title: "Алданги хуулийн дээд хэмжээнээс өндөр",
      explain: (f) => {
        const r = f.num("rate")!;
        return `Гэрээнд хоногт ${percent(String(r))} хувь гэж бичсэн. Хуульд хоногт 0,5 хувиас хэтрэхгүй гэж заасан. Жишээ нь 1 000 000 төгрөг хоцорвол хоногт хамгийн ихдээ 5 000 төгрөг, гэрээнд бичсэнээр ${group(r * 10_000)} төгрөг болно.`;
      },
      advice: (f) => (f.mine() ? "0,5 хувь, эсвэл түүнээс бага болгуулахыг хүсээрэй." : "0,5 хувиас илүүг нь нэхэхэд маргаан гарна. Хуулийн хэмжээнд оруулж бичээрэй."),
      text: (f, c) => lateText(payer(f, c)),
      law: ["232.6"],
    },
    {
      id: "once",
      level: "limit",
      when: (f) => f.is("form", "once") && (f.num("rate") ?? 0) > 50,
      title: "Торгууль хуулийн дээд хэмжээнээс өндөр",
      explain: (f) => `Гэрээнд ${percent(String(f.num("rate")))} хувийн торгууль гэж бичсэн. Хуульд анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй гэж заасан.`,
      advice: "Торгуулийн хэмжээг багасгуулахыг хүсээрэй. Хэтэрхий их торгуулийг шүүх ч багасгаж болдог.",
      text: (f, c) => `${payer(f, c)} үүргээ гүйцэтгээгүй бол гүйцэтгээгүй үүргийнхээ үнийн дүнгийн 10 хувийн торгууль төлнө.`,
      law: ["232.4", "232.8"],
    },
    {
      id: "cap",
      level: "limit",
      when: (f) => (f.num("cap") ?? 0) > 50,
      title: "Алдангийн нийт дүн 50 хувиас хэтэрч болохоор бичигджээ",
      explain: (f) => `Гэрээнд нийт дүнг ${percent(String(f.num("cap")))} хувь хүртэл гэж бичсэн. Хуульд анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй гэж заасан.`,
      advice: "Дээд хэмжээг 50 хувь, эсвэл түүнээс бага болгуулаарай.",
      text: "Алданги, торгуулийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй.",
      law: ["232.4"],
    },
    {
      id: "base",
      level: "care",
      when: (f) => f.mine() && f.is("form", "daily") && f.is("base", "whole"),
      title: "Алдангийг үлдсэн дүнгээс биш, нийт дүнгээс бодохоор байна",
      explain: "Та ихэнхийг нь төлсөн, хийсэн байсан ч бүтэн дүнгээс алданги бодогдоно. Хуульд алдангийг гүйцэтгээгүй үүргийн үнийн дүнгээс бодохоор заасан.",
      advice: "Зөвхөн төлөөгүй, хийгээгүй хэсгээс бодохоор засуулаарай.",
      text: (f, c) => lateText(payer(f, c)),
      law: ["232.6"],
    },
    {
      id: "fixed",
      level: "care",
      when: (f) => f.mine() && f.is("form", "daily") && f.num("sum") !== null,
      title: "Хоногийн алдангийг тогтмол дүнгээр бичжээ",
      explain: (f) => `Хоногт ${group(f.num("sum")!)} төгрөг гэж бичсэн. Энэ нь хоцорсон дүнгийнхээ 0,5 хувиас их эсэхийг тооцоолоорой: жишээ нь 1 000 000 төгрөг хоцорвол хуулийн дээд хэмжээ хоногт 5 000 төгрөг.`,
      advice: "Тогтмол дүнгийн оронд хувиар бичүүлбэл хуулийн хэмжээнээс хэтрэхгүй.",
      text: (f, c) => lateText(payer(f, c)),
      law: ["232.6"],
    },
  ],
  whole: [
    {
      id: "oneSided",
      level: "care",
      when: (all) => (all.length > 0 && all.every((f) => f.mine() && !f.theirs()) ? all : []),
      title: "Хариуцлага зөвхөн танд тооцохоор байна",
      explain: (_, c) => `Та хоцорвол алданги, торгууль төлнө. Харин ${c.you.n} хоцорвол юу болохыг бичээгүй. Гэрээнд анз заагаагүй бол түүнийг нэхэх эрхгүй, зөвхөн учирсан хохирлоо нотолж нэхнэ.`,
      advice: "Хоёр талд адилхан хариуцлага бичүүлээрэй.",
      text: (_, c) => lateText(c.You.N),
      law: ["232.7"],
    },
  ],
  missing: {
    title: "Хоцорвол ямар хариуцлага хүлээх нь бичигдээгүй",
    why: (c) => `Гэрээнд анз заагаагүй бол хэн нь ч алданги, торгууль нэхэх эрхгүй. ${c.You.N} хоцорвол та учирсан хохирлоо л нотолж нэхнэ.`,
    text: "Үүргээ хугацаанд нь гүйцэтгээгүй тал хоцорсон хоног тутамд гүйцэтгээгүй үүргийнхээ үнийн дүнгийн 0,5 хувийн алданги нөгөө талдаа төлнө. Алдангийн нийт дүн мөн үнийн дүнгийн 50 хувиас хэтрэхгүй.",
    law: ["232.7"],
    words: ["алданг", "торгуул", "анз"],
  },
};

export const CHANGE: Topic = {
  id: "change",
  label: "Нөхцөл, үнийг өөрчлөх",
  find: "A clause that lets a party change the price, fee, schedule or any other term after signing, or says how the contract may be changed.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж өөрчлөх",
      ask: "how the change is made",
      options: [
        { id: "alone", label: "Нэг тал дангаараа", ask: "one party decides alone; telling the other party is not consent" },
        { id: "agree", label: "Хоёр тал тохиролцоно", ask: "only by agreement of both parties" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн өөрчлөх", ask: "the party that may change it alone; both if agreement of both is needed" },
    { id: "notice", kind: "count", unit: "хоног", label: "Хэд хоногийн өмнө мэдэгдэх", ask: "days of advance notice of the change" },
  ],
  note: "Нөхцөл байдал илт өөрчлөгдвөл талууд гэрээгээ нийцүүлэхийг бие биеэсээ шаардаж болно гэж хуульд заасан.",
  law: ["220.1", "220.3"],
  also: "үнэ нэмэх нэмэгдэх дангаараа өөрчлөх",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f) => f.is("how", "alone") && f.theirs() && !f.mine(),
      title: "Нөгөө тал үнэ, нөхцөлийг дангаараа өөрчилж болохоор байна",
      explain: `Та зөвшөөрөөгүй байхад гэрээ тань өөр болж болзошгүй. ${STANDARD}`,
      advice: "Өөрчлөлтийг зөвхөн хоёр тал бичгээр тохиролцож хийхээр засуулаарай.",
      text: "Гэрээний үнэ, нөхцөлийг зөвхөн талууд бичгээр харилцан тохиролцож өөрчилнө.",
      law: ["202.2.4", "202.2.7"],
    },
  ],
};

export const END: Topic = {
  id: "end",
  label: "Гэрээг цуцлах",
  find: "Who may end the contract (цуцлах, татгалзах) before its term, for what reason and with how much notice. Make one entry for each party and each reason.",
  fields: [
    { id: "who", kind: "who", label: "Хэн цуцлах", ask: "the party that may end it" },
    {
      id: "ground",
      kind: "choice",
      label: "Ямар үед",
      ask: "when it may be ended",
      options: [
        { id: "free", label: "Хэдийд ч, шалтгаангүй", ask: "at any time, without a reason" },
        { id: "breach", label: "Нөгөө тал үүргээ зөрчвөл", ask: "if the other party breaks the contract, for example pays late" },
        { id: "other", label: "Бусад шалтгаанаар", ask: "for another reason named in the contract" },
      ],
    },
    { id: "notice", kind: "count", unit: "хоног", label: "Хэд хоногийн өмнө мэдэгдэх", ask: "days of advance notice, or days given to put the breach right (a month is 30); 0 if it says at once or without notice" },
  ],
  note: "Нэг тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол нөгөө тал гэрээнээс татгалзаж болно. Татгалзах тухайгаа нөгөө талдаа мэдэгдэнэ.",
  law: ["204.1", "225.1", "225.2"],
  also: "цуцлах болих зогсоох татгалзах дуусгах",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.theirs() && f.is("ground", "free") && (f.none("notice") || f.num("notice") === 0),
      title: "Нөгөө тал шалтгаангүйгээр, урьдчилж мэдэгдэлгүй цуцалж болохоор байна",
      explain: `Гэрээ нэг өдөр дуусаж, та бэлтгэлгүй үлдэж болзошгүй. ${STANDARD}`,
      advice: "Урьдчилж мэдэгдэх хугацаа оруулаарай.",
      text: "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа 30 хоногийн өмнө бичгээр мэдэгдэнэ.",
      law: ["204.1", "202.2.3"],
    },
    {
      id: "now",
      level: "care",
      when: (f) => f.theirs() && f.is("ground", "breach", "other") && f.num("notice") === 0,
      title: "Зөрчлөө засах хугацаа өгөхгүйгээр цуцлахаар байна",
      explain: `Нэг удаа хоцорсон ч гэрээ шууд цуцлагдаж болзошгүй. Хуульд эхлээд нэмэлт хугацаа өгөх, эсвэл сануулахаар заасан. ${STANDARD}`,
      advice: "Зөрчлөө засах хугацааг бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчвөл нөгөө тал зөрчлийг арилгах 10 хоногийн хугацааг бичгээр өгнө. Энэ хугацаанд арилгаагүй бол гэрээнээс татгалзаж болно.",
      law: ["225.1", "225.2", "202.2.9"],
    },
  ],
  whole: [
    {
      id: "oneSided",
      level: "care",
      when: (all) => (all.some((f) => f.theirs() && !f.mine()) && !all.some((f) => f.mine()) ? all.filter((f) => f.theirs()) : []),
      title: "Цуцлах эрхийг зөвхөн нөгөө талд бичжээ",
      explain: "Таны цуцлах эрхийг гэрээнд дурдаагүй. Хуулиар бол нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй үед та ч гэрээнээс татгалзаж болно. Гэрээндээ бичүүлчихвэл маргаангүй.",
      advice: "Хоёр талд адилхан эрх бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчвөл нөгөө тал зөрчлийг арилгах 10 хоногийн хугацааг бичгээр өгнө. Энэ хугацаанд арилгаагүй бол гэрээнээс татгалзаж болно.",
      law: ["225.1"],
    },
  ],
  missing: {
    title: "Гэрээг яаж цуцлах нь бичигдээгүй",
    why: "Хэн, ямар үед, хэд хоногийн өмнө мэдэгдэж цуцлах нь тодорхойгүй бол маргаан гарна. Бичээгүй ч нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол хуулиар гэрээнээс татгалзаж болно.",
    text: "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа 30 хоногийн өмнө бичгээр мэдэгдэнэ. Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно.",
    law: ["204.1", "225.1"],
    words: ["цуцал", "цуцла", "татгалз"],
  },
};

export const LOCKED: Topic = {
  id: "locked",
  label: "Хугацаанаас өмнө болих",
  find: "A clause that forbids a party to leave the contract early, or makes that party lose money (a prepayment, a deposit, a fee) for leaving early.",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party that may not leave or loses the money" },
    {
      id: "how",
      kind: "choice",
      label: "Ямар үр дагавартай",
      ask: "what the clause says",
      options: [
        { id: "banned", label: "Болих эрхгүй", ask: "the party has no right to leave early" },
        { id: "pay", label: "Мөнгө алдана, төлнө", ask: "the party may leave but loses or pays money" },
      ],
    },
  ],
  note: "Урт хугацаатай гэрээг хүндэтгэн үзэх шалтгаан гарвал хугацаанаас нь өмнө дуусгаж болно гэж хуульд заасан.",
  law: ["221.1", "221.2"],
  also: "эрт гарах болих цуцалбал",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.mine() && f.is("how", "banned"),
      title: "Та хугацаанаас өмнө болих эрхгүй гэжээ",
      explain: `Хуулиар урт хугацаатай гэрээг хүндэтгэн үзэх шалтгаан гарвал хугацаанаас нь өмнө дуусгаж болно. ${STANDARD}`,
      advice: "Хүндэтгэх шалтгаан гарсан, эсвэл нөгөө тал үүргээ зөрчсөн үед болих эрхээ бичүүлээрэй.",
      text: "Хүндэтгэн үзэх шалтгаан гарсан, эсхүл нөгөө тал үүргээ зөрчиж, бичгээр өгсөн хугацаанд арилгаагүй бол аль ч тал гэрээнээс татгалзаж болно.",
      law: ["221.1", "202.2.8"],
    },
    {
      id: "pay",
      level: "care",
      when: (f) => f.mine() && f.is("how", "pay"),
      title: "Хугацаанаас өмнө боливол та мөнгө алдахаар байна",
      explain: `Хэдэн төгрөг болохыг урьдчилж тооцоолоорой. Нөгөө тал үүргээ зөрчсөнөөс болж цуцалсан үед ч мөнгөө алдахаар ойлгогдож болзошгүй. ${STANDARD}`,
      advice: "Нөгөө талын буруугаас болж цуцалбал энэ заалт хамаарахгүй гэдгийг бичүүлээрэй.",
      text: (_, c) => `${c.You.N} үүргээ зөрчсөнөөс болж ${c.Me.n} гэрээнээс татгалзсан бол ${c.Me.n} анз, торгууль төлөхгүй бөгөөд урьдчилж төлсөн мөнгөө буцаан авна.`,
      law: ["202.2.10", "202.2.15"],
    },
  ],
};

export const REFUND: Topic = {
  id: "refund",
  label: "Төлсөн мөнгийг буцаах",
  find: "Whether, how much and when money already paid (prepayment, advance, fee) is given back if the contract ends or is not carried out.",
  fields: [
    { id: "who", kind: "who", label: "Хэний мөнгө", ask: "the party that paid the money" },
    {
      id: "back",
      kind: "choice",
      label: "Буцаах эсэх",
      ask: "what is given back",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back" },
        { id: "part", label: "Хэсгийг нь буцаана", ask: "a part, or the sum less some costs" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "everything" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which it is given back (a month is 30)" },
  ],
  note: "Гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаана гэж хуульд заасан. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ.",
  law: ["205.1", "208.3"],
  also: "урьдчилгаа буцаах буцааж авах мөнгөө",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f) => f.mine() && f.is("back", "never"),
      title: "Төлсөн мөнгийг буцаахгүй гэжээ",
      explain: "Нөгөө талын буруугаас болж цуцалсан ч мөнгө тань буцахгүй мэт бичигджээ. Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаадаг.",
      advice: "Ямар үед, хэдийг, хэзээ буцаахыг бичүүлээрэй.",
      text: (_, c) => `Гэрээ цуцлагдвал ${c.You.N} гүйцэтгээгүй хэсэгт ногдох төлбөрийг 10 хоногийн дотор ${c.Me.d} буцаан төлнө. ${c.Me.G} буруугаас болж цуцлагдсан бол баримтаар нотолсон зардлаа суутгаж болно.`,
      law: ["205.1"],
    },
    {
      id: "noTerm",
      level: "care",
      when: (f) => f.mine() && f.is("back", "part", "full") && f.none("days"),
      title: "Мөнгийг хэзээ буцаах нь бичигдээгүй",
      explain: "Хугацаа бичээгүй бол та шаардсанаас хойш 10 хоногийн дотор буцаахаар хуульд заасан. Гэрээндээ бичүүлбэл илүү баттай.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `Гэрээ цуцлагдвал ${c.You.N} буцаах мөнгийг 10 хоногийн дотор ${c.Me.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
};

export const LIABILITY: Topic = {
  id: "liability",
  label: "Хариуцлагаас чөлөөлөх",
  find: "A clause that frees a party from paying for damage or for breaking the contract, limits how much it pays, or puts every risk on the other party.",
  fields: [
    { id: "who", kind: "who", label: "Хэнийг чөлөөлсөн", ask: "the party that is freed or protected" },
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Ямар ч хохирлыг хариуцахгүй", ask: "that party is never responsible, or no exception is made for damage it causes itself" },
        { id: "cap", label: "Дээд дүнгээр хязгаарласан", ask: "that party pays only up to a limit" },
        { id: "some", label: "Тодорхой тохиолдолд л", ask: "only in named cases outside its control, for example a natural disaster" },
      ],
    },
  ],
  note: "Гэрээний нэг тал үүргээ зөрчвөл нөгөө тал нь учирсан хохирлоо нэхэж болно. Санаатай зөрчсөний хариуцлагаас урьдчилж чөлөөлж болохгүй.",
  law: ["219.1", "219.4"],
  also: "хариуцахгүй хохирол эрсдэл",
  rules: [
    {
      id: "all",
      level: "limit",
      when: (f) => f.theirs() && !f.mine() && f.is("scope", "all"),
      title: "Нөгөө тал ямар ч хохирол хариуцахгүй гэжээ",
      explain: `Ийм өргөн заалт санаатай учруулсан хохирлыг ч хамарна. Санаатай зөрчсөний хариуцлагаас урьдчилж чөлөөлөхөөр тохиролцож болохгүй гэж хуульд заасан. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулах, эсвэл зөвхөн хоёр талын хүчин чадлаас гадуур нөхцөлд хамаарахаар засуулаарай.",
      text: "Үүргээ зөрчсөн тал нөгөө талдаа учруулсан хохирлыг нөхөн төлнө. Урьдчилан мэдэх, зайлсхийх боломжгүй гамшиг, онцгой нөхцөл байдлаас болсон бол энэ хамаарахгүй.",
      law: ["219.4", "202.2.11", "202.2.12"],
    },
    {
      id: "cap",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && f.is("scope", "cap"),
      title: "Нөгөө талын төлөх хохирлыг хязгаарлажээ",
      explain: `Танд илүү их хохирол учирсан ч тэр дүнгээс хэтрэхгүй мэт бичигджээ. ${STANDARD}`,
      advice: "Хязгаарыг хасуулах, эсвэл санаатай, илт болгоомжгүй үйлдэлд хамаарахгүй гэдгийг бичүүлээрэй.",
      text: "Энэ хязгаар санаатай, эсхүл илт болгоомжгүй үйлдлээс учирсан хохиролд хамаарахгүй.",
      law: ["219.4", "202.2.12"],
    },
  ],
};

export const RENEW: Topic = {
  id: "renew",
  label: "Өөрөө сунгагдах",
  find: "The contract is extended or renewed by itself if nobody objects.",
  fields: [
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сараар сунгах", ask: "the length of each extension in months (a year is 12)" },
    { id: "notice", kind: "count", unit: "хоног", label: "Хэд хоногийн өмнө татгалзах", ask: "how many days before the end a party must object (a month is 30)" },
  ],
  note: "Гэрээ өөрөө сунгагдахаас өмнө хэлэх өдрөө тэмдэглээд аваарай.",
  also: "сунгах сунгагдах хугацаа дуусах",
  rules: [
    {
      id: "long",
      level: "care",
      when: (f) => (f.num("months") ?? 0) > 12,
      title: "Нэг жилээс урт хугацаагаар өөрөө сунгагдана",
      explain: "Мартаад өнгөрөөвөл олон сараар үүрэг хүлээнэ. Бараа, үйлчилгээг тогтмол авдаг бэлэн гэрээнд нэг жилээс урт хугацаагаар өөрөө сунгагдах нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Өөрөө сунгагдахгүй, эсвэл нэг сараар сунгагдахаар засуулаарай.",
      text: "Гэрээний хугацааг зөвхөн талууд бичгээр тохиролцож сунгана.",
      law: ["202.3.2"],
    },
    {
      id: "early",
      level: "care",
      when: (f) => (f.num("notice") ?? 0) > 90,
      title: "Татгалзахаа гурван сараас ч өмнө хэлэхээр байна",
      explain: "Ийм эрт хэлэхээ мартвал гэрээ сунгагдаж, та үлдсэн хугацааны төлбөрөө төлнө. Бараа, үйлчилгээг тогтмол авдаг бэлэн гэрээнд гурван сараас урт хугацаа тавьсан нь хүчин төгөлдөр бус болох тохиолдлыг хуульд заасан.",
      advice: "Татгалзах хугацааг 30 хоног болгуулаарай.",
      text: "Гэрээг сунгахгүй бол энэ тухайгаа дуусахаас 30 хоногийн өмнө нөгөө талдаа мэдэгдэнэ.",
      law: ["202.3.3"],
    },
    {
      id: "self",
      level: "care",
      when: (f) => (f.num("months") ?? 0) <= 12 && (f.num("notice") ?? 0) <= 90,
      title: "Гэрээ өөрөө сунгагдахаар байна",
      explain: "Хугацаа дуусахад та юу ч хэлэхгүй бол гэрээ үргэлжилж, төлбөр ч үргэлжилнэ.",
      advice: "Хэрэггүй бол хэлэх өдрөө утсандаа тэмдэглээрэй, эсвэл өөрөө сунгагдахгүй болгуулаарай.",
      text: "Гэрээний хугацааг зөвхөн талууд бичгээр тохиролцож сунгана.",
    },
  ],
};

export const ASSIGN: Topic = {
  id: "assign",
  label: "Гэрээг өөр хүнд шилжүүлэх",
  find: "A party may hand over the contract, its duties, or its right to collect the money to a third party.",
  fields: [
    { id: "who", kind: "who", label: "Хэн шилжүүлэх", ask: "the party that may hand it over" },
    {
      id: "consent",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "whether the other party must agree",
      options: [
        { id: "free", label: "Зөвшөөрөлгүй", ask: "no consent is needed" },
        { id: "ask", label: "Зөвшөөрөл авч байж", ask: "only with consent, or handing over is forbidden" },
      ],
    },
  ],
  note: "Мөнгө нэхэх эрхээ өөр хүнд зөвшөөрөлгүйгээр шилжүүлж болно, харин гэрээгээр үүнийг хязгаарлаж болно гэж хуульд заасан. Өрийг өөр хүнд шилжүүлэхэд нэхэх эрхтэй талтай тохиролцоно.",
  law: ["123.2", "123.3", "124.1"],
  also: "шилжүүлэх гуравдагч этгээд зарах",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && f.is("consent", "free"),
      title: "Нөгөө тал гэрээг танаас асуухгүйгээр өөр хүнд шилжүүлж болно",
      explain: "Та мэдэхгүй хүнтэйгээ гэрээний харилцаатай үлдэж болзошгүй. Мөнгө нэхэх эрхээ шилжүүлэхийг хууль зөвшөөрдөг ч гэрээгээр хязгаарлаж болно.",
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр шилжүүлэхээр засуулаарай.",
      text: "Аль ч тал гэрээгээр олж авсан эрх, хүлээсэн үүргээ нөгөө талын бичгээр өгсөн зөвшөөрөлгүйгээр бусдад шилжүүлэхгүй.",
      law: ["123.2", "123.3", "124.1"],
    },
  ],
};

export const DISPUTE: Topic = {
  id: "dispute",
  label: "Маргаан шийдэх",
  find: "How disputes about the contract are settled: talks, mediation, arbitration or a court.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэн шийдэх",
      ask: "who decides in the end",
      options: [
        { id: "court", label: "Шүүх", ask: "a court" },
        { id: "arbitration", label: "Арбитр", ask: "arbitration (арбитр)" },
        { id: "mediation", label: "Эвлэрүүлэн зуучлал", ask: "mediation (эвлэрүүлэн зуучлал) first" },
        { id: "talk", label: "Зөвхөн ярилцана", ask: "only talks between the parties are named" },
      ],
    },
  ],
  note: "Гэрээндээ арбитраар шийдүүлэхээр тохироогүй бол маргааныг шүүх шийднэ.",
  law: ["IHSH-13.3"],
  also: "маргаан шүүх гомдол",
  rules: [
    {
      id: "arbitration",
      level: "care",
      when: (f) => f.is("how", "arbitration"),
      title: "Маргааныг шүүх биш, арбитр шийдэхээр байна",
      explain: "Арбитраар шийдүүлэхээр тохирсон бол нэг тал хүсэхэд шүүх таны нэхэмжлэлийг хянахгүй болж болно. Арбитрын зардал шүүхийн хураамжаас өөр байдаг.",
      advice: "Аль арбитр, зардал нь ойролцоогоор хэд болохыг асуугаарай. Шүүхээр шийдүүлэхийг хүсвэл заалтаа солиулна.",
      text: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол шүүхээр шийдвэрлүүлнэ.",
      law: ["IHSH-13.2", "L12456-10.1"],
    },
    {
      id: "mediation",
      level: "care",
      when: (f) => f.is("how", "mediation"),
      title: "Шүүхээс өмнө эвлэрүүлэн зуучлалаар орохоор байна",
      explain: "Ингэж тохирсон бол шүүхэд өгөхөөс өмнө эвлэрүүлэн зуучлалд заавал ханддаг. Энэ шатыг алгасвал шүүх нэхэмжлэлийг хүлээж авахгүй байж болно.",
      advice: "Маргаан гарвал эхлээд эвлэрүүлэн зуучлалд хандахаа санаарай.",
      law: ["IHSH-13.5", "IHSH-65.1.3"],
    },
  ],
};

export const DATA: Topic = {
  id: "data",
  label: "Хувийн мэдээлэл",
  find: "Consent to collect, use or pass on a person's personal information (identity, phone, credit or health information).",
  fields: [
    { id: "who", kind: "who", label: "Хэний мэдээлэл", ask: "the party whose information it is" },
    {
      id: "share",
      kind: "choice",
      label: "Хэнд өгөх",
      ask: "whether it may be passed on",
      options: [
        { id: "others", label: "Бусад байгууллага, хүнд өгнө", ask: "it may be given to third parties" },
        { id: "own", label: "Зөвхөн энэ гэрээнд ашиглана", ask: "it is used only for this contract or kept secret" },
      ],
    },
  ],
  note: "Мэдээллийг тань хэнд дамжуулах, ямар мэдээлэл болохыг танилцуулж байж зөвшөөрөл авдаг. Зөвшөөрлөө хэдийд ч цуцалж болно.",
  law: ["L16390288615991-8.2.6", "L16390288615991-8.7"],
  also: "мэдээлэл нууц регистр утас",
  rules: [
    {
      id: "others",
      level: "care",
      when: (f) => f.mine() && f.is("share", "others"),
      title: "Таны мэдээллийг бусдад өгөхийг зөвшөөрүүлж байна",
      explain: "Хуулиар мэдээллийг тань хэнд, юуг дамжуулахаа танд танилцуулж байж зөвшөөрөл авна. Нэргүй, ерөнхий бичсэн бол хаана хүрэхийг мэдэхгүй.",
      advice: "Хэнд, ямар мэдээлэл өгөхийг нэрлүүлж бичүүлээрэй. Зөвшөөрлөө дараа нь ч цуцалж болно.",
      text: (_, c) => `${c.You.N} ${c.Me.G} хувийн мэдээллийг зөвхөн энэ гэрээг биелүүлэхэд ашиглана. Бусдад дамжуулах бол хэнд, ямар мэдээлэл болохыг нэрлэж, ${c.Me.abl} бичгээр зөвшөөрөл авна.`,
      law: ["L16390288615991-8.2.6", "L16390288615991-8.7", "L16390288615991-8.11"],
    },
  ],
};

export const SILENCE: Topic = {
  id: "silence",
  label: "Хариу өгөөгүйг зөвшөөрсөнд тооцох",
  find: "Silence counts as consent, or a notice counts as received or accepted although the party did not answer.",
  fields: [{ id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party whose silence counts as consent" }],
  law: ["42.9"],
  rules: [
    {
      id: "mine",
      level: "care",
      when: (f) => f.mine(),
      title: "Та хариу өгөхгүй бол зөвшөөрсөнд тооцохоор байна",
      explain: "Гэрээнд ингэж заасан бол хариу өгөөгүйг зөвшөөрсөн гэж үздэг. Мэдэгдлийг хараагүй байсан ч нөхцөл өөрчлөгдөж болзошгүй.",
      advice: "Зөвхөн бичгээр зөвшөөрсөн үед хүчинтэй байхаар засуулаарай.",
      text: "Гэрээний нөхцөлийг өөрчлөхөд талууд бичгээр зөвшөөрлөө өгнө. Хариу өгөөгүйг зөвшөөрсөнд тооцохгүй.",
      law: ["42.9", "202.2.6"],
    },
  ],
};

export const ANNEX: Topic = {
  id: "annex",
  label: "Дагалдах журам, хавсралт",
  find: "Other papers that are made part of the contract: internal rules, general conditions, price lists, annexes.",
  law: ["200.3.2"],
  rules: [
    {
      id: "read",
      level: "care",
      when: () => true,
      title: "Гэрээнд өөр бичиг дагалдана",
      explain: "Тэр бичигт бичсэн зүйл танд мөн үйлчилнэ. Танилцах боломж өгөөгүй урьдчилан бэлдсэн нөхцөл гэрээний хэсэг болохгүй гэж хуульд заасан ч гарын үсэг зурсны дараа үүнийг нотлох хэцүү.",
      advice: "Дагалдах бичиг бүрийг авч уншаад, гэрээндээ хавсаргуулаарай.",
      law: ["200.3.2"],
    },
  ],
};

export const CURRENCY: Topic = {
  id: "currency",
  label: "Гадаад валют",
  find: "A price or payment set in a foreign currency, or in төгрөг by the exchange rate of a foreign currency.",
  law: ["L484-4.1"],
  also: "доллар юань вон ханш валют",
  rules: [
    {
      id: "foreign",
      level: "limit",
      when: () => true,
      title: "Үнийг гадаад валютаар тогтоожээ",
      explain: "Монголбанкны зөвшөөрөлгүйгээр бараа, ажил, үйлчилгээний үнийг гадаад валютаар тогтоох, төлөхийг хуулиар хориглосон. Банк, банк бус санхүүгийн байгууллагын хадгаламж, зээл, түүнтэй адилтгах үйлчилгээний гэрээнд энэ хориг хамаарахгүй. Ханш өөрчлөгдөхөд төгрөгөөр тооцсон дүн ч өөрчлөгдөнө.",
      advice: "Банк, банк бус санхүүгийн байгууллагын зээл, хадгаламжийн гэрээ биш бол үнийг төгрөгөөр бичүүлээрэй.",
      text: "Гэрээний үнийг төгрөгөөр тогтоож, төгрөгөөр төлнө.",
      law: ["L484-4.1", "L484-4.4"],
    },
  ],
};

export const PAPERS: Topic = {
  id: "papers",
  label: "Бичиг баримт авч үлдэх",
  find: "A party keeps the original documents of the other party (identity card, passport, diploma, vehicle or property certificate).",
  fields: [
    { id: "who", kind: "who", label: "Хэний бичиг баримт", ask: "the party whose documents are kept" },
    {
      id: "what",
      kind: "choice",
      label: "Ямар баримт",
      ask: "which document",
      options: [
        { id: "id", label: "Иргэний үнэмлэх", ask: "the identity card (иргэний үнэмлэх)" },
        { id: "pass", label: "Гадаад паспорт, төрсний, гэрлэлтийн гэрчилгээ", ask: "a passport, or a birth or marriage certificate" },
        { id: "other", label: "Диплом, машин, байрны гэрчилгээ, бусад", ask: "a diploma, a vehicle or property certificate, or another document" },
      ],
    },
  ],
  also: "үнэмлэх паспорт диплом гэрчилгээ барьцаа",
  rules: [
    {
      id: "id",
      level: "limit",
      when: (f) => f.is("what", "id"),
      title: "Иргэний үнэмлэх барьцаалахыг хуулиар хориглосон",
      explain: "Иргэний үнэмлэхийг бусдад шилжүүлэх, барьцаалахыг хориглоно гэж хуульд заасан. Барьцаалсан, барьцаалуулсан хоёр талыг хоёуланг нь торгохоор заасан байдаг.",
      advice: "Үнэмлэхийг барьцаанд өгч, авч болохгүй. Шаардлагатай бол хуулбарыг нь хавсаргана.",
      law: ["L13537-6.5", "L12695-15.24#2"],
    },
    {
      id: "pass",
      level: "limit",
      when: (f) => f.is("what", "pass"),
      title: "Паспорт, иргэний бүртгэлийн гэрчилгээг барьцаалж болохгүй",
      explain: "Гадаад паспорт, улсын бүртгэлийн гэрчилгээг барьцаалсан, барьцаалуулсан хүн, байгууллагыг торгохоор хуульд заасан. Үүргийн баталгаа болгож эхийг нь авч үлдвэл барьцаа гэж үзэгдэж болзошгүй.",
      advice: "Эхийг нь барьцаанд өгч, авч болохгүй. Шаардлагатай бол хуулбарыг нь хавсаргана.",
      law: ["L12695-15.24#2"],
    },
    {
      id: "other",
      level: "care",
      when: (f) => f.mine() && f.is("what", "other"),
      title: "Эх баримтыг тань нөгөө тал авч үлдэхээр байна",
      explain: "Маргаан гарвал баримтаа буцааж авахад хугацаа алдаж болзошгүй.",
      advice: "Хуулбарыг нь өгөхийг санал болгоорой. Эхийг нь өгөх бол юу, хэзээ, хэнд өгснөө бичгээр баталгаажуулж, буцаах өдрийг бичүүлээрэй.",
      text: (_, c) => `${c.You.N} ${c.Me.abl} хүлээн авсан бичиг баримтын эхийг гэрээ дуусгавар болсон өдөр буцаан өгнө.`,
    },
  ],
};

export const PRICE: Topic = {
  id: "price",
  label: "Үнэ, төлбөр",
  find: "The price or fee to be paid and when it is paid.",
  fields: [{ id: "sum", kind: "money", label: "Дүн", ask: "the main price in төгрөг" }],
  also: "үнэ төлбөр мөнгө",
  missing: {
    title: "Үнэ, төлөх хугацаа тодорхой бичигдээгүй",
    why: "Хэдэн төгрөгийг, хэзээ, яаж төлөх нь бичигдээгүй бол маргаан гарахад тохирсноо нотлоход хэцүү болно.",
    text: "Гэрээний нийт үнэ ____________________ төгрөг. Үүнийг 20___ оны ___ сарын ___-ны өдөр ____________________ дансанд шилжүүлнэ.",
    words: ["төгрөг", "₮", "үнэ", "хөлс"],
  },
};

export const TERM: Topic = {
  id: "term",
  label: "Хугацаа",
  find: "The dates on which the contract starts and ends, or the date by which the main duty must be done.",
  also: "хугацаа огноо хэзээ",
  missing: {
    title: "Хугацаа бичигдээгүй",
    why: "Хэзээ эхэлж, хэзээ дуусах нь тодорхойгүй бол хоцорсон эсэхийг тогтооход хэцүү. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэхээр хуульд заасан.",
    text: "Гэрээ 20___ оны ___ сарын ___-ны өдрөөс 20___ оны ___ сарын ___-ны өдрийг дуустал хүчинтэй.",
    law: ["208.3"],
    words: ["хугацаа", "өдөр", "сарын"],
  },
};

export const PARTIES: Topic = {
  id: "parties",
  label: "Талуудын нэр, хаяг",
  find: "The clause or heading that names the parties: names, registration numbers, addresses. One entry.",
  missing: {
    title: "Талуудын нэр, регистр, хаяг дутуу",
    why: "Маргаан гарвал шүүхэд нөгөө талын овог нэр, хаягийг заавал бичдэг. Дутуу бол нэхэмжлэл гаргахад саад болно.",
    text: "Нэг талаас ____________________ (регистрийн дугаар ____________________, хаяг ____________________, утас __________), нөгөө талаас ____________________ (регистрийн дугаар ____________________, хаяг ____________________, утас __________) энэ гэрээг байгуулав.",
    law: ["IHSH-62.1.3"],
    words: ["регистр", "рд", "овог", "хаяг"],
  },
};

/** Гарын үсэг зурахаас өмнө, ямар ч гэрээнд */
export const BEFORE: readonly Before[] = [
  { text: "Өөрчлөхөөр тохирсон зүйл бүрийг гэрээнд бичүүлээрэй. Амаар амласныг дараа нь нотлох хэцүү." },
  { text: "Хоосон зураас бүрийг бөглөөрэй. Хоосон үлдвэл дараа нь өөр тоо, нэр бичигдэх эрсдэлтэй." },
  { text: "Нөгөө талын иргэний үнэмлэх, компани бол улсын бүртгэлийн гэрчилгээг үзэж, гэрээнд бичсэн нэр, дугаартай тулгаарай." },
  { text: "Хуудас бүрд хоёр тал гарын үсэг зурж, нэг хувийг нь өөртөө авч үлдээрэй.", law: ["42.7"] },
];

/** Тайлан дээр гарах дарааллаар */
export const GENERAL: readonly Topic[] = [PARTIES, PRICE, TERM, PENALTY, REFUND, LOCKED, END, CHANGE, LIABILITY, CURRENCY, RENEW, ASSIGN, PAPERS, DATA, SILENCE, ANNEX, DISPUTE];
