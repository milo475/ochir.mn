import { percent } from "@/lib/bichuuleh/text";
import { labourChange, labourCurrency, labourDispute, labourPapers, strict, type Scope } from "@/lib/geree/check/topics/shared-c-labour";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Ажлаас гарсны дараа өрсөлдөхгүй байх гэрээ (HT-72). `a` — ажилтан, `b` — ажил олгогч. Хуульд таван нөхцөлийг заавал тусгахаар заасан
 * (HT-72.2): үндэслэл, үйл ажиллагааны төрөл, нутаг дэвсгэр, хугацаа, олговор; тус бүр өөрийн сэдэвтэй. Хуулийн хэмжээ зөвхөн
 * хөдөлмөрийн харилцаанд үйлчилнэ: хоёр бизнесийн тохиролцоонд Өрсөлдөөний тухай хууль хамаарна (L12-11), тэнд хэмжээ хэлэхгүй.
 * Ердийн гэрээтэй ажилтанд хориг тавихыг хууль «хориглоно» гэж бичээгүй, зөвхөн онцгой гэрээтэйд зөвшөөрсөн тул «care» гэж хэлнэ.
 */
const worker = (c: CheckCtx, ...what: string[]) => c.found("worker").some((f) => f.is("what", ...what));
const firm = (c: CheckCtx) => worker(c, "firm");
const mine = (c: CheckCtx) => c.me === "a";
/** Зөвхөн ажиллаж байх үеийн хоригтой гэрээнд гарсны дараах хоригийн дүрэм хамаарахгүй */
const after = (c: CheckCtx) => !c.found("during").length || c.found("term").length > 0 || c.found("activity").length > 0;
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const SCOPE: Scope = {
  of: (c) => (firm(c) ? "no" : worker(c, "special", "ordinary", "job", "trial") ? "yes" : "maybe"),
  maybe: "Энэ дүрэм хөдөлмөрийн гэрээтэй ажилтанд үйлчилнэ. Өөр нэртэй гэрээтэй ч жинхэнэ ажилтан шиг ажилладаг бол хөдөлмөрийн гэрээ байгуулсанд тооцдог.",
  law: ["HT-72.1", "HT-41.3"],
};

/** Дутуу заалтын тайлбарт: ажилтан эсэх нь мэдэгдэхгүй бол дүрэм хэнд үйлчлэхийг хэлнэ */
const only = (c: CheckCtx, why: string) => (SCOPE.of(c) === "yes" ? why : `${why} Энэ дүрэм хөдөлмөрийн гэрээтэй ажилтанд үйлчилнэ.`);
const VOID = "Ажилтны эрхийг хуульд зааснаас дордуулсан нөхцөл хүчин төгөлдөр бус.";
const secretText = (c: CheckCtx) => `${c.A.N} ажил үүргээ гүйцэтгэх явцад олж мэдсэн ${c.B.g} дараах нууцыг бусдад задруулахгүй: ____________________.`;
const payText = (c: CheckCtx) =>
  `${c.B.N} үл өрсөлдөх хугацаанд ${c.A.d} хамгийн сүүлийн сарын цалин хөлснийх нь ____ хувьтай тэнцэх олговрыг сар бүрийн ____-ны өдөр олгоно. Энэ нь 50 хувиас доогуур байж болохгүй. Цалин хөлсөнд үндсэн цалин, нэмэгдэл, нэмэгдэл хөлс, ээлжийн амралтын цалин, шагнал урамшуулал орно.`;
const termText = (c: CheckCtx) => `${c.A.N} хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсон өдрөөс хойш ____ сарын хугацаанд үл өрсөлдөх үүрэг хүлээнэ. Энэ хугацаа нэг жилээс хэтрэхгүй.`;
const areaText = "Үл өрсөлдөх үүрэг дараах нутаг дэвсгэрт эрхлэх ажил, үйл ажиллагаанд хамаарна: ____________________. Гадаадад ажиллахад энэ үүрэг хамаарахгүй.";
const activityText = (c: CheckCtx) =>
  `Үл өрсөлдөх үүрэг ${c.B.g} эрхэлдэг дараах төрлийн үйл ажиллагаанд хамаарна: ____________________. ${c.A.N} энэ төрлийн үйл ажиллагаагаар ${c.B.com} шууд өрсөлдөгч аж ахуйн нэгж, байгууллага, хувь хүнд ажиллахгүй, өөрөө ийм үйл ажиллагаа эрхлэхгүй. Бусад ажлыг чөлөөтэй эрхэлнэ.`;
const FINED = "Олговрыг хүндэтгэх шалтгаангүйгээр хугацаанд нь олгоогүй, дутуу олгосон ажил олгогчийг торгохоор хуульд заасан.";

const WORKER: Topic = {
  id: "worker",
  label: "Хэн үүрэг хүлээж байна",
  find: "The clause or heading that shows who promises not to compete and what contract that person works under: an employment contract with special conditions (онцгой нөхцөл бүхий хөдөлмөрийн гэрээ), another employment contract, a contract for services, or a contract between two businesses. One entry for the whole contract.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар гэрээтэй хүн",
      ask: "who promises not to compete",
      options: [
        { id: "special", label: "Онцгой нөхцөл бүхий гэрээтэй ажилтан", ask: "an employee, and the text says онцгой нөхцөл бүхий хөдөлмөрийн гэрээ" },
        { id: "ordinary", label: "Ердийн гэрээтэй ажилтан", ask: "an employee, and the text says that the employment contract is an ordinary one (ердийн)" },
        { id: "job", label: "Ажилтан, гэрээнийх нь төрөл бичигдээгүй", ask: "an employee (ажилтан); the text does not say whether the employment contract is special or ordinary" },
        { id: "trial", label: "Туршилт, дагалдангаар ажилладаг, эсвэл 18 нас хүрээгүй", ask: "an employee who, by the text, is now on probation (туршилтын хугацаанд), is an apprentice (дагалдан), or is under 18" },
        { id: "contract", label: "Хөлсөөр ажиллах, гүйцэтгэгчийн гэрээтэй хүн", ask: "a person who works under a contract for services or work (хөлсөөр ажиллах гэрээ, ажил гүйцэтгэх гэрээ), not as an employee" },
        { id: "firm", label: "Хоёр бизнес, хувь нийлүүлэгч", ask: "two businesses, business partners or shareholders, or the seller of a business; no employment at all" },
      ],
    },
  ],
  note: "Хуульд ажлаас гарсны дараа өрсөлдөхгүй байх тохиролцоог онцгой нөхцөл бүхий хөдөлмөрийн гэрээтэй ажилтантай хийхээр заасан. Ийм гэрээг гүйцэтгэх удирдлагын түвшний, эсвэл өмчлөгчийн эрхийн хэсгийг хэрэгжүүлдэг ажилтантай байгуулдаг.",
  law: ["HT-72.1", "HT-65.1"],
  also: "захирал менежер онцгой туршилт дагалдан",
  rules: [
    {
      id: "trial",
      level: "limit",
      when: (f, c) => after(c) && f.is("what", "trial"),
      title: "Ийм ажилтанд өрсөлдөхгүй байх үүрэг хүлээлгэхийг хориглосон",
      explain: (_, c) =>
        `18 нас хүрээгүй, туршилтаар, дагалднаар ажиллаж байгаа ажилтанд ажлаас гарсны дараа өрсөлдөхгүй байх үүрэг хүлээлгэхийг хуулиар хориглосон. ${mine(c) ? "Сурсан, мэддэг ажлаа хаана хийх нь таны эрх." : "Ийм ажилтантай зөвхөн нууц хадгалах нөхцөл тохиролцож болно."}`,
      advice: (_, c) => (mine(c) ? "Хоригийг бүхэлд нь хасуулаарай. Ажил олгогч нууцаа хамгаалах бол нууц хадгалах заалт хангалттай." : "Хоригийг хасаж, нууцаа хамгаалах заалт үлдээгээрэй."),
      text: (_, c) => secretText(c),
      law: ["HT-72.6", "HT-74.1"],
    },
    {
      id: "ordinary",
      level: "care",
      when: (f, c) => after(c) && f.is("what", "ordinary"),
      title: "Ердийн гэрээтэй ажилтанд ийм хориг тавих үндэслэл хуульд алга",
      explain: (_, c) =>
        `Хуульд ажлаас гарсны дараа өрсөлдөхгүй байх тохиролцоог онцгой нөхцөл бүхий хөдөлмөрийн гэрээтэй ажилтантай хийхээр заасан. Ийм гэрээг гүйцэтгэх удирдлагын түвшний, эсвэл өмчлөгчийн эрхийн хэсгийг хэрэгжүүлдэг ажилтантай байгуулдаг. ${VOID} ${
          mine(c) ? "Тиймээс маргаан гарвал энэ хоригийг хүчингүй гэж үзүүлэхээр шаардах үндэслэл танд бий." : "Тиймээс маргаан гарвал энэ хориг хүчингүй болох эрсдэлтэй."
        }`,
      advice: (_, c) => (mine(c) ? "Хоригийг хасуулж, нууц хадгалах үүрэгтэй үлдэхийг санал болгоорой." : "Ердийн гэрээтэй ажилтантай нууц хадгалах нөхцөл тохиролцоорой."),
      text: (_, c) => secretText(c),
      law: ["HT-72.1", "HT-65.1", "HT-12.3", "HT-74.1"],
    },
    {
      id: "job",
      level: "care",
      when: (f, c) => after(c) && f.is("what", "job"),
      title: "Ажилтны гэрээ «онцгой нөхцөл бүхий» эсэх нь бичигдээгүй",
      explain: (_, c) =>
        `Энэ нь хоригийн хамгийн чухал нөхцөл. Хуульд ажлаас гарсны дараа өрсөлдөхгүй байх тохиролцоог онцгой нөхцөл бүхий хөдөлмөрийн гэрээтэй, өөрөөр хэлбэл гүйцэтгэх удирдлагын түвшний, эсвэл өмчлөгчийн эрхийн хэсгийг хэрэгжүүлдэг ажилтантай хийхээр заасан. ${
          mine(c) ? "Таны гэрээ ердийнх бол ийм хориг тавих үндэслэл хуульд алга." : "Ажилтны гэрээ ердийнх бол энэ хориг маргаанд хүчингүй болох эрсдэлтэй."
        }`,
      advice: (_, c) =>
        mine(c)
          ? "Хөдөлмөрийн гэрээгээ гаргаж, нэр, эхний заалтыг нь уншаарай. Ердийн гэрээтэй бол хоригийг хасуулж, нууц хадгалах үүрэг үлдээхийг санал болгоорой."
          : "Хөдөлмөрийн гэрээг нь шалгаж, онцгой нөхцөл бүхий гэрээ бол огноо, дугаарыг нь бичээрэй. Ердийн гэрээ бол зөвхөн нууц хадгалах нөхцөл тохиролцоорой.",
      text: (_, c) =>
        mine(c)
          ? `Үл өрсөлдөх үүрэг ${c.A.n} ${c.B.com} онцгой нөхцөл бүхий хөдөлмөрийн гэрээ байгуулсан байх үед л үйлчилнэ. Ийм гэрээгүй бол энэ үүргийг хүлээхгүй.`
          : `Энэ гэрээ талуудын хооронд байгуулсан онцгой нөхцөл бүхий хөдөлмөрийн гэрээнд дагалдана. Хөдөлмөрийн гэрээний огноо, дугаар: ____________________. ${c.A.G} албан тушаал: ____________________.`,
      law: ["HT-72.1", "HT-65.1", "HT-74.1"],
    },
    {
      id: "contract",
      level: "care",
      when: (f, c) => after(c) && f.is("what", "contract"),
      title: "Хөдөлмөрийн гэрээгүй хүнд өрсөлдөхгүй байх үүрэг хүлээлгэжээ",
      explain: (_, c) =>
        `Нэг жилээс хэтрэхгүй хугацаа, сар бүрийн олговор зэрэг хамгаалалтыг хуульд хөдөлмөрийн гэрээтэй ажилтанд зориулж заасан. Хөлсөөр ажиллах, ажил гүйцэтгэх гэрээнд эдгээр шууд үйлчлэхгүй байж болно. Харин ${
          mine(c) ? "та" : "тэр хүн"
        } жинхэнэ ажилтан шиг ажилладаг бол хөдөлмөрийн гэрээ байгуулсанд тооцдог.`,
      advice: (_, c) => (mine(c) ? "Хоригийн хугацаа, газар, олговрыг гэрээндээ тодорхой бичүүлээрэй. Бусад захиалагчтай ажиллах эрхээ үлдээгээрэй." : "Хоригийг богино, нарийн болгож, хариуд нь олгох төлбөрийг бичээрэй."),
      law: ["HT-72.1", "HT-72.3", "HT-72.4", "HT-41.3"],
    },
    {
      id: "firm",
      level: "care",
      when: (f) => f.is("what", "firm"),
      title: "Энэ нь ажилтны биш, хоёр бизнесийн хоорондын тохиролцоо бололтой",
      explain: "Ажилтанд зориулсан хугацаа, олговрын дүрэм энд үйлчлэхгүй. Харин аж ахуй эрхлэгчид хоорондоо үнээ хэлэлцэн тогтоох, зах зээлийг нутаг дэвсгэр, худалдан авагч, барааны төрлөөр хуваарилахыг хуулиар хориглосон.",
      advice: "Тохиролцоо энэ хоригт хамаарах эсэхийг гарын үсэг зурахаасаа өмнө өрсөлдөөний асуудал хариуцсан төрийн байгууллагаас асуугаарай.",
      law: ["L12-11.1.1", "L12-11.1.2"],
    },
  ],
};

const TERM: Topic = {
  id: "term",
  label: "Хоригийн хугацаа",
  find: "How long after the employment ends the person may not compete. One entry; if clauses name different times, one entry for each. The time of the employment itself belongs to the topic during, a ban on serving customers to clients, the duty of secrecy to secret.",
  fields: [
    { id: "months", kind: "count", unit: "сар", max: 365, label: "Ажлаас гарснаас хойш хэдэн сар", ask: "the number of months after the employment ends (a year is 12)" },
    {
      id: "more",
      kind: "choice",
      label: "Уртсах эсэх",
      ask: "whether it can last longer than a fixed time; empty if only a fixed time is named",
      options: [
        { id: "open", label: "Хугацаагүй", ask: "it has no end, lasts for life, or lasts until the employer allows competing" },
        { id: "extend", label: "Сунгаж болно", ask: "a time is set, but it can be extended, or starts again after a breach" },
      ],
    },
  ],
  note: "Ажлаас гарсны дараа өрсөлдөхгүй байх хугацаа нэг жилээс илүүгүй байна гэж хуульд заасан.",
  law: ["HT-72.3"],
  also: "хугацаа жил сар гарсны дараа",
  rules: [
    ...strict(SCOPE, {
      id: "long",
      level: "limit",
      when: (f) => (f.num("months") ?? 0) > 12,
      title: "Хориг нэг жилээс урт үргэлжлэхээр байна",
      explain: (f) => `Гэрээнд ${f.num("months")} сар гэж бичсэн. Ажлаас гарснаас хойш өрсөлдөхгүй байх хугацаа нэг жилээс илүүгүй байна гэж хуульд заасан. ${VOID}`,
      advice: (_, c) => (mine(c) ? "12 сар, эсвэл түүнээс богино болгуулаарай. Богино байх тусам дараагийн ажлаа олоход хялбар." : "12 сар, эсвэл түүнээс богино болгож засаарай. Сар бүр олговор төлөх тул хэрэгтэй хугацаагаа л бичээрэй."),
      text: (_, c) => termText(c),
      law: ["HT-72.3", "HT-72.4", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "open",
      level: "limit",
      when: (f) => f.is("more", "open"),
      title: "Хоригт эцсийн хугацаа тавиагүй байна",
      explain: `Ажлаас гарснаас хойш өрсөлдөхгүй байх хугацааг гэрээнд тусгах бөгөөд тэр нь нэг жилээс илүүгүй байна гэж хуульд заасан. ${VOID}`,
      advice: "Хугацааг сараар бичүүлээрэй. Хамгийн ихдээ 12 сар.",
      text: (_, c) => termText(c),
      law: ["HT-72.2", "HT-72.3", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "extend",
      level: "care",
      when: (f) => f.is("more", "extend") && (f.num("months") ?? 0) <= 12,
      title: "Хоригийн хугацааг уртасгаж болохоор бичжээ",
      explain: "Сунгасан, дахин тоолсон ч нийт хугацаа ажлаас гарснаас хойш нэг жилээс хэтрэхгүй. Хязгаарыг нь бичээгүй бол хоригийг дуусахгүй мэт ойлгож, маргаан гарна.",
      advice: "Сунгах заалтыг хасуулах, эсвэл нийт хугацаа 12 сараас хэтрэхгүй гэж нэмүүлээрэй.",
      text: (_, c) => termText(c),
      law: ["HT-72.3"],
    }),
  ],
  missing: {
    title: "Хориг хэдэн сар үргэлжлэх нь бичигдээгүй",
    why: (c) => only(c, "Хуулиар хоригийн хугацааг гэрээнд тусгадаг. Ажлаас гарснаас хойш нэг жилээс илүү байж болохгүй."),
    text: termText,
    law: ["HT-72.1", "HT-72.2", "HT-72.3"],
    words: ["жил", "сарын хугацаа", "сарын турш"],
    when: (c) => after(c) && !firm(c),
  },
};

const PRICE: Topic = {
  id: "price",
  label: "Хоригийн хугацааны олговор",
  find: "The money that the employer pays the worker for not competing after the employment ends (олговор, нөхөн төлбөр), or a statement that nothing is paid, or that it is already included in the wage. One entry for how much is paid (if clauses name different amounts, one for each), and a separate entry for a clause that stops or lowers it when the worker finds another job. Withdrawing the whole ban belongs to the topic end.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж олгох",
      ask: "how it is paid",
      options: [
        { id: "none", label: "Олгохгүй", ask: "nothing is paid for not competing" },
        { id: "in", label: "Цалин, урамшуулалд орсон гэж үзнэ", ask: "it counts as already included in the wage, a bonus or other money paid during the employment" },
        { id: "month", label: "Сар бүр", ask: "every month while the ban lasts" },
        { id: "once", label: "Нэг удаа", ask: "as one sum, or in a few parts that are not monthly" },
        { id: "may", label: "Ажил олгогчийн шийдвэрээр", ask: "the employer may pay it, or decides itself whether and how much to pay" },
        { id: "cut", label: "Өөр ажилд орвол зогсоно, багасна", ask: "it stops or becomes smaller when the worker finds another job or other income that the contract allows" },
      ],
    },
    { id: "share", kind: "percent", label: "Сарын цалингийн хэдэн хувь", ask: "how much is paid for one month, as a percentage of the worker's monthly pay" },
    {
      id: "base",
      kind: "choice",
      label: "Юунаас бодох",
      ask: "which pay the percentage is taken from",
      options: [
        { id: "full", label: "Сүүлийн сарын цалин хөлс", ask: "the pay (цалин, цалин хөлс) of the last month" },
        { id: "basic", label: "Зөвхөн үндсэн цалин", ask: "only the base wage (үндсэн цалин)" },
        { id: "mean", label: "Дундаж цалин", ask: "the average pay (дундаж цалин хөлс) of some months" },
      ],
    },
    { id: "sum", kind: "money", label: "Тогтсон дүн", ask: "the fixed sum in төгрөг that is paid for one month; empty if it is one sum for the whole time" },
  ],
  note: "Хоригийн хугацаанд ажил олгогч ажилтанд хамгийн сүүлийн сарын цалин хөлснийх нь 50-аас доошгүй хувийн олговрыг сар бүр олгоно гэж хуульд заасан.",
  law: ["HT-72.4"],
  also: "олговор нөхөн төлбөр мөнгө цалин хувь",
  rules: [
    ...strict(SCOPE, {
      id: "none",
      level: "limit",
      when: (f, c) => after(c) && f.is("how", "none", "in"),
      title: (f) => (f.is("how", "none") ? "Хоригийн хугацаанд олговор өгөхгүй гэжээ" : "Олговрыг цалинд аль хэдийн орсон гэж бичжээ"),
      explain: (f) =>
        `Ажлаас гарсны дараа хориг үйлчлэх сар бүр ажил олгогч хамгийн сүүлийн сарын цалин хөлсний 50-аас доошгүй хувийн олговор олгоно гэж хуульд заасан. ${
          f.is("how", "none") ? "" : "Ажиллаж байхад авсан цалин, урамшуулал үүнийг орлохгүй. "
        }${FINED}`,
      advice: (_, c) => (mine(c) ? "Олговрын хувь, өгөх өдрийг бичүүлээрэй. Олговоргүй бол энэ үүргийг хүлээхгүй гэдгээ хэлээрэй." : "Олговор төлөх боломжгүй бол хоригийг хасаж, зөвхөн нууц хадгалах үүрэг үлдээгээрэй."),
      text: (_, c) => payText(c),
      law: ["HT-72.4", "HT-101.1", "HT-12.3", "L12695-10.16#5"],
    }),
    ...strict(SCOPE, {
      id: "may",
      level: "limit",
      when: (f, c) => after(c) && f.is("how", "may"),
      title: "Олговор өгөх эсэхийг ажил олгогч өөрөө шийдэхээр байна",
      explain: `Хориг үйлчлэх хугацаанд олговрыг сар бүр олгохыг хуулиар ажил олгогчид үүрэг болгосон. Хэмжээ нь хамгийн сүүлийн сарын цалин хөлсний 50 хувиас доошгүй байна. ${VOID}`,
      advice: "«Олгож болно» гэснийг «олгоно» болгож, хувь, өгөх өдрийг нь бичүүлээрэй.",
      text: (_, c) => payText(c),
      law: ["HT-72.4", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "low",
      level: "limit",
      when: (f, c) => after(c) && !f.is("how", "none", "in", "may", "cut", "once") && !f.is("base", "mean") && f.num("share") !== null && f.num("share")! < 50,
      title: "Олговор хуулийн доод хэмжээнээс бага",
      explain: (f) => `Гэрээнд ${percent(String(f.num("share")))} хувь гэж бичсэн. Хуулиар нэг сарын олговор хамгийн сүүлийн сарын цалин хөлсний 50 хувиас доошгүй байна. Жишээ нь сүүлийн сард 2 000 000 төгрөг авсан бол сарын олговор 1 000 000 төгрөгөөс багагүй. ${FINED}`,
      advice: (_, c) => (mine(c) ? "50 хувь, эсвэл түүнээс их болгуулаарай." : "50 хувь, эсвэл түүнээс их болгож засаарай. Дутууг нь ажилтан нэхэх эрхтэй."),
      text: (_, c) => payText(c),
      law: ["HT-72.4", "HT-12.3", "L12695-10.16#5"],
    }),
    ...strict(SCOPE, {
      id: "base",
      level: "care",
      when: (f, c) => after(c) && !f.is("how", "none", "in", "may", "cut") && (f.is("base", "mean") || (f.is("base", "basic") && (f.num("share") === null || f.num("share")! >= 50))),
      title: (f) => (f.is("base", "mean") ? "Олговрыг дундаж цалингаас бодохоор байна" : "Олговрыг зөвхөн үндсэн цалингаас бодохоор байна"),
      explain: (f) =>
        f.is("base", "mean")
          ? `Хуульд олговрыг хамгийн сүүлийн сарын цалин хөлсөөр тооцож, 50-аас доошгүй хувийг олгохоор заасан. ${f.num("share") !== null && f.num("share")! < 50 ? `Гэрээнд дундаж цалингийн ${percent(String(f.num("share")))} хувь гэж бичсэн нь үүнд хүрэхгүй байж болзошгүй.` : "Дундаж нь сүүлийн сарынхаас бага бол олговор хуулийн доод хэмжээнд хүрэхгүй байж болно."}`
          : "Хуульд олговрыг «цалин хөлс»-өөр тооцохоор заасан. Түүнд үндсэн цалингаас гадна нэмэгдэл, нэмэгдэл хөлс, ээлжийн амралтын цалин, шагнал урамшуулал орно. Зөвхөн үндсэн цалингаас бодвол олговор хуулийн доод хэмжээнд хүрэхгүй байж болно.",
      advice: "Олговрыг хамгийн сүүлийн сарын нийт цалин хөлснөөс бодохоор засуулаарай.",
      text: (_, c) => payText(c),
      law: ["HT-72.4", "HT-101.1"],
    }),
    ...strict(SCOPE, {
      id: "once",
      level: "care",
      when: (f, c) => after(c) && f.is("how", "once"),
      title: "Олговрыг сар бүр биш, нэг дор өгөхөөр байна",
      explain: "Хуульд олговрыг хориг үйлчлэх хугацаанд сар бүр олгохоор заасан. Нэг дор өгөх дүнг хоригийн сарын тоонд хуваахад сар тутамд нь хамгийн сүүлийн сарын цалин хөлсний 50 хувь хүрэхгүй бол хуулийн доод хэмжээнээс бага болно.",
      advice: "Сар бүрийн дүнг тооцоод, сар бүр олгохоор засуулаарай.",
      text: (_, c) => payText(c),
      law: ["HT-72.4"],
    }),
    ...strict(SCOPE, {
      id: "cut",
      level: "care",
      when: (f, c) => after(c) && f.is("how", "cut"),
      title: "Өөр ажилд орвол олговор зогсох, багасахаар байна",
      explain: (_, c) => `Хуульд олговрыг хориг үйлчлэх хугацаанд сар бүр олгохоор заасан, өөр орлого олсон бол зогсооно гэсэн заалт алга. ${mine(c) ? "Та хоригийг биелүүлж, өөр төрлийн ажил хийж байхад олговроо алдаж болзошгүй." : "Ажилтан хоригийг биелүүлж байхад олговрыг хуулийн доод хэмжээнээс багасгавал маргаан гарна."}`,
      advice: "Зөвшөөрөгдсөн ажил хийж олсон орлого олговорт нөлөөлөхгүй гэж бичүүлээрэй.",
      text: (_, c) => `${c.A.N} үл өрсөлдөх хугацаанд энэ гэрээгээр хориглоогүй ажил хийж, орлого олсон нь олговрыг бууруулах, зогсоох үндэслэл болохгүй.`,
      law: ["HT-72.4"],
    }),
    ...strict(SCOPE, {
      id: "vague",
      level: "care",
      when: (f, c) => after(c) && !f.is("how", "none", "in", "may", "cut", "once") && f.none("share") && f.none("sum"),
      title: "Олговрын хэмжээ бичигдээгүй",
      explain: "Хуулиар олговрыг гэрээнд тусгадаг. Сарын олговор хамгийн сүүлийн сарын цалин хөлсний 50 хувиас доошгүй байна. Хэмжээг нь бичээгүй бол хэдийг өгөх талаар маргаан гарна.",
      advice: "Хувь, өгөх өдрийг нь бичүүлээрэй.",
      text: (_, c) => payText(c),
      law: ["HT-72.2", "HT-72.4"],
    }),
    ...strict(SCOPE, {
      id: "fixed",
      level: "care",
      when: (f, c) => after(c) && !f.is("how", "none", "in", "may", "cut", "once") && f.none("share") && f.num("sum") !== null,
      title: "Олговрыг хувиар биш, тогтсон дүнгээр бичжээ",
      explain: (f) => `Гэрээнд сард ${group(f.num("sum")!)} төгрөг гэж бичсэн. Хуулиар энэ нь хамгийн сүүлийн сарын цалин хөлсний 50 хувиас доошгүй байна. Ажлаас гарах үед цалин нэмэгдсэн байвал тогтсон дүн хуулийн доод хэмжээнд хүрэхгүй байж болно.`,
      advice: "Ажилтны одоогийн сарын цалингийн талтай харьцуулаарай. «Хамгийн сүүлийн сарын цалин хөлсний 50 хувиас багагүй» гэж нэмүүлээрэй.",
      text: (_, c) => payText(c),
      law: ["HT-72.4"],
    }),
  ],
  missing: {
    title: "Хоригийн хугацаанд олговор өгөх нь бичигдээгүй",
    why: (c) =>
      only(
        c,
        mine(c)
          ? "Хуулиар хориг үйлчлэх сар бүр танд хамгийн сүүлийн сарын цалин хөлсний 50-аас доошгүй хувийн олговор олгоно. Олговрыг гэрээнд тусгахаар ч заасан. Бичээгүй ч хуулийн энэ шаардлага хэвээр, гэхдээ гэрээндээ бичүүлбэл нэхэхэд хялбар."
          : "Хуулиар хориг үйлчлэх сар бүр ажилтанд хамгийн сүүлийн сарын цалин хөлсний 50-аас доошгүй хувийн олговор олгоно. Олговрыг гэрээнд тусгахаар ч заасан. Бичээгүй ч хуулийн энэ шаардлага хэвээр тул хоригоо шаардахад маргаан гарна.",
      ),
    text: payText,
    law: ["HT-72.1", "HT-72.2", "HT-72.4"],
    words: ["олговор", "олговр", "нөхөн төлбөр"],
    when: (c) => after(c) && !firm(c),
  },
};

const AREA: Topic = {
  id: "area",
  label: "Хориг үйлчлэх газар",
  find: "Where the person may not compete after the employment ends: a city, a province, all of Mongolia, other countries, or everywhere. One entry.",
  fields: [
    {
      id: "where",
      kind: "choice",
      label: "Хаана",
      ask: "the widest place that the ban covers",
      options: [
        { id: "place", label: "Нэрлэсэн хот, аймаг, дүүрэг", ask: "named towns, provinces, districts or a distance from the workplace, all in Mongolia" },
        { id: "country", label: "Монгол Улс даяар", ask: "the whole of Mongolia, and no other country" },
        { id: "abroad", label: "Гадаадад ч", ask: "other countries too, or the whole world" },
        { id: "open", label: "Хаана ч, улсыг нь нэрлээгүй", ask: "everywhere or without any limit of place, without naming other countries" },
      ],
    },
  ],
  note: "Хориг үйлчлэх нутаг дэвсгэрийг гэрээнд тусгана. Ажилтан гадаадад ажиллахад хориг хамаарахгүй гэж хуульд заасан.",
  law: ["HT-72.2", "HT-72.5"],
  also: "нутаг дэвсгэр хот гадаад улс",
  rules: [
    ...strict(SCOPE, {
      id: "abroad",
      level: "limit",
      when: (f) => f.is("where", "abroad"),
      title: "Хоригийг гадаадад ч үйлчлэхээр бичжээ",
      explain: `Өрсөлдөхгүй байх үүрэг ажилтан гадаадад ажиллахад хамаарахгүй гэж хуульд заасан. ${VOID}`,
      advice: "Гадаадтай холбоотой хэсгийг хасуулж, Монгол дахь газрыг нь нэрлүүлээрэй.",
      text: areaText,
      law: ["HT-72.5", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "open",
      level: "care",
      when: (f) => f.is("where", "open"),
      title: "Хориг хаана үйлчлэх хязгаар алга",
      explain: "Хуулиар хориг үйлчлэх нутаг дэвсгэрийг гэрээнд тусгадаг. Гадаадад ажиллахад хориг хамаарахгүй. Газрыг нэрлээгүй бол аль ажил зөвшөөрөгдөхийг мэдэх боломжгүй.",
      advice: "Ажил олгогчийн үнэхээр ажилладаг хот, аймгийг нэрлүүлээрэй.",
      text: areaText,
      law: ["HT-72.2", "HT-72.5"],
    }),
    ...strict(SCOPE, {
      id: "country",
      level: "care",
      when: (f, c) => mine(c) && f.is("where", "country"),
      title: "Хориг Монгол даяар үйлчлэхээр байна",
      explain: "Хуульд нутаг дэвсгэрийг гэрээнд тусгахаар заасан ч хэр том байхыг хэлээгүй. Ажил олгогч нэг хотод л ажилладаг бол ийм өргөн хориг танд илүү ачаа болно.",
      advice: "Ажил олгогчийн салбар, харилцагчтай хот, аймгаар хязгаарлуулаарай.",
      text: areaText,
      law: ["HT-72.2"],
    }),
  ],
  missing: {
    title: "Хориг хаана үйлчлэх нь бичигдээгүй",
    why: (c) => only(c, "Хуулиар хориг үйлчлэх нутаг дэвсгэрийг гэрээнд тусгадаг. Бичээгүй бол өөр хот, аймагт ажиллаж болох эсэх нь маргаантай үлдэнэ. Гадаадад ажиллахад хориг хамаарахгүй."),
    text: areaText,
    law: ["HT-72.1", "HT-72.2", "HT-72.5"],
    words: ["нутаг дэвсгэр", "хотод", "хотын", "аймаг", "монгол улс", "гадаад"],
    when: (c) => after(c) && !firm(c),
  },
};

const ACTIVITY: Topic = {
  id: "activity",
  label: "Юуг хориглосон",
  find: "What work or business the person may not do after the employment ends, and who decides which firm is a competitor. One entry for the ban itself, and a separate entry for a clause that only says who or what decides which firm is a competitor. A sentence that only says which work stays allowed does not belong here. The same ban during the employment belongs to the topic during, serving customers to clients, family members or shares to others.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар ажил",
      ask: "how wide the ban is; empty in an entry that only says who decides",
      options: [
        { id: "named", label: "Нэрлэсэн төрлийн ажил, нэрлэсэн өрсөлдөгч", ask: "the kind of business is named (for example coffee shops, selling tiles), or the competitors are listed by name" },
        { id: "rival", label: "«Өрсөлдөгч» гэж ерөнхий", ask: "only competitors or the same kind of business, without naming the kind or the competitors" },
        { id: "branch", label: "Бүх салбар, мэргэжил", ask: "a whole sector or the worker's whole profession: the words are салбарт, мэргэжлээр or similar, also if the sector is named" },
        { id: "any", label: "Ямар ч өөр ажил", ask: "any other employer or any business at all" },
      ],
    },
    {
      id: "judge",
      kind: "choice",
      label: "Өрсөлдөгч мөн эсэхийг хэн шийдэх",
      ask: "who decides whether a firm is a competitor; empty if the contract does not say",
      options: [
        { id: "boss", label: "Ажил олгогч дангаараа", ask: "the employer alone decides" },
        { id: "both", label: "Гэрээний тодорхойлолт, хоёр тал", ask: "a definition or list in the contract, or both parties together" },
      ],
    },
  ],
  note: "Хуулиар зөвхөн ажил олгогчтой шууд өрсөлдөгчид ажиллах, өөрөө шууд өрсөлдөх үйл ажиллагаа эрхлэхийг хориглохоор тохиролцож болно. Үйл ажиллагааны төрлийг гэрээнд тусгана.",
  law: ["HT-72.1", "HT-72.2"],
  also: "өрсөлдөгч салбар мэргэжил бизнес",
  rules: [
    ...strict(SCOPE, {
      id: "any",
      level: "limit",
      when: (f) => f.is("what", "any"),
      title: "Гарсны дараа ямар ч өөр ажил хийхийг хориглож байна",
      explain: `Хуулиар зөвхөн ажил олгогчтой шууд өрсөлдөгчид ажиллах, өөрөө шууд өрсөлдөх үйл ажиллагаа эрхлэхийг хориглохоор тохиролцож болно. Өрсөлдөөнгүй ажлыг хориглох нь үүнээс гадуур. ${VOID}`,
      advice: "Хоригийг ажил олгогчтой шууд өрсөлдөх, нэрлэсэн төрлийн ажлаар хязгаарлуулаарай.",
      text: (_, c) => activityText(c),
      law: ["HT-72.1", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "branch",
      level: "care",
      when: (f) => f.is("what", "branch"),
      title: "Бүх салбар, мэргэжлээр ажиллахыг хориглохоор байна",
      explain: (_, c) =>
        `Хуулиар хориг ажил олгогчтой шууд өрсөлдөх ажилд л хамаардаг. Нэг салбарт өрсөлддөггүй газар ч олон бий. ${mine(c) ? "Ингэж өргөн бичвэл мэргэжлээрээ огт ажиллаж чадахгүй болж болзошгүй." : "Хэт өргөн бичсэн хэсэг нь маргаанд хүчингүй болох эрсдэлтэй."}`,
      advice: "Үйл ажиллагааны төрлийг нарийн нэрлүүлээрэй.",
      text: (_, c) => activityText(c),
      law: ["HT-72.1", "HT-72.2", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "rival",
      level: "care",
      when: (f) => f.is("what", "rival"),
      title: "Ямар төрлийн ажил хориотойг нэрлээгүй байна",
      explain: "Хуулиар хориг хамаарах үйл ажиллагааны төрлийг гэрээнд тусгадаг. «Өрсөлдөгч» гэж ерөнхий бичвэл аль газар хамаарахыг тал бүр өөрөөр ойлгож, маргаан гарна.",
      advice: "Төрлийг нь нэрлүүлээрэй. Өрсөлдөгчдийн нэрийг жагсаавал бүр тодорхой.",
      text: (_, c) => activityText(c),
      law: ["HT-72.2"],
    }),
    ...strict(SCOPE, {
      id: "boss",
      level: "care",
      when: (f) => f.is("judge", "boss"),
      title: "Хэн өрсөлдөгч болохыг ажил олгогч дангаараа шийдэхээр байна",
      explain: (_, c) =>
        `Хуулиар хориг хамаарах үйл ажиллагааны төрлийг гэрээнд тусгадаг. ${mine(c) ? "Ажил олгогч дараа нь дангаараа шийдвэл таны олсон аль ч ажлыг хориотой гэж хэлж болзошгүй." : "Дараа нь дангаараа шийдвэл ажилтан зөвшөөрөхгүй, маргаан гарна."}`,
      advice: "Өрсөлдөгчийг гэрээндээ тодорхойлох, эсвэл нэрээр нь жагсаахаар засуулаарай.",
      text: (_, c) => activityText(c),
      law: ["HT-72.1", "HT-72.2"],
    }),
  ],
  missing: {
    title: "Гарсны дараа ямар ажил хориотой нь бичигдээгүй",
    why: (c) => only(c, "Хуулиар хориг хамаарах үйл ажиллагааны төрлийг гэрээнд тусгадаг. Бичээгүй бол ямар ажил хийж болохыг мэдэх боломжгүй."),
    text: activityText,
    law: ["HT-72.1", "HT-72.2"],
    words: ["өрсөлд", "ижил төрл", "үйл ажиллагаа"],
    when: (c) => after(c) && !firm(c),
  },
};

const REASON: Topic = {
  id: "reason",
  label: "Хоригийн үндэслэл",
  find: "Why the ban after the employment is agreed: which business or production secrets it protects, or another purpose. One entry. The duty to keep secrets belongs to the topic secret.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуны төлөө",
      ask: "the purpose that the contract names",
      options: [
        { id: "named", label: "Нэрлэсэн нууцыг хамгаалах", ask: "to protect secrets that are named, for example price lists, customer lists, recipes, source code" },
        { id: "vague", label: "Нууц, ашиг сонирхлыг хамгаалах гэж ерөнхий", ask: "only in general words: to protect secrets or interests, without naming what the secret is" },
        { id: "other", label: "Өөр зорилго", ask: "another purpose only, for example to keep the worker, to recover training costs, or to hold down competition" },
      ],
    },
  ],
  note: "Хуулиар ажлаас гарсны дараах хоригийг үйлдвэрлэл, бизнесийн нууцаа хамгаалах зорилгоор тохиролцдог. Үндэслэлийг нь гэрээнд тусгана.",
  law: ["HT-72.1", "HT-72.2"],
  also: "нууц зорилго үндэслэл яагаад",
  rules: [
    ...strict(SCOPE, {
      id: "vague",
      level: "care",
      when: (f, c) => after(c) && f.is("what", "vague"),
      title: "Ямар нууцыг хамгаалах гэж байгааг нэрлээгүй",
      explain: (_, c) => `Хуулиар хоригийн үндэслэлийг гэрээнд тусгадаг, зорилго нь үйлдвэрлэл, бизнесийн нууцаа хамгаалах. ${mine(c) ? "Таны мэддэг ямар нууцаас болж хориглож байгааг бичээгүй бол хориг хэрэгтэй эсэхийг шалгах боломжгүй." : "Хамгаалах нууцаа нэрлээгүй бол маргаан гарахад хоригоо тайлбарлахад хэцүү."}`,
      advice: "Ажилтны үнэхээр мэддэг нууцыг нэрлэж бичүүлээрэй. Ийм нууц байхгүй бол хоригийг хасуулаарай.",
      text: (_, c) => reasonText(c),
      law: ["HT-72.1", "HT-72.2"],
    }),
    ...strict(SCOPE, {
      id: "other",
      level: "care",
      when: (f, c) => after(c) && f.is("what", "other"),
      title: "Хоригийн зорилго нь нууц хамгаалах биш байна",
      explain: "Хуульд ажлаас гарсны дараах хоригийг үйлдвэрлэл, бизнесийн нууцаа хамгаалах зорилгоор тохиролцохоор заасан. Ажилтнаа явуулахгүй байх, сургалтын зардлаа нөхөх зэрэг өөр зорилго үүнд хамаарахгүй.",
      advice: "Хамгаалах нууц байхгүй бол хоригийг хасуулаарай. Байгаа бол үндэслэлийг нь засуулаарай.",
      text: (_, c) => reasonText(c),
      law: ["HT-72.1", "HT-72.2"],
    }),
  ],
  missing: {
    title: "Яагаад хориглож байгаа үндэслэл нь бичигдээгүй",
    why: (c) => only(c, "Хуулиар хоригийн үндэслэлийг гэрээнд тусгадаг. Зорилго нь үйлдвэрлэл, бизнесийн нууцаа хамгаалах."),
    text: reasonText,
    law: ["HT-72.1", "HT-72.2"],
    words: ["нууц", "зорилгоор"],
    when: (c) => after(c) && !firm(c),
  },
};
function reasonText(c: CheckCtx) {
  return `${c.A.N} ажил үүргийнхээ дагуу ${c.B.g} үйлдвэрлэл, бизнесийн дараах нууцтай танилцана: ____________________. Талууд энэ нууцыг хамгаалах зорилгоор үл өрсөлдөх үүргийг харилцан тохиролцов.`;
}

const DURING: Topic = {
  id: "during",
  label: "Ажиллаж байх хугацааны хориг",
  find: "A ban on other work, a second job or the worker's own business while the employment goes on. One entry. The ban after the employment ends belongs to the topics term and activity.",
  fields: [
    {
      id: "scope",
      kind: "choice",
      label: "Ямар ажлыг хориглосон",
      ask: "which other work is forbidden during the employment",
      options: [
        { id: "any", label: "Ямар ч өөр ажил", ask: "any other job or business, with no way to get permission" },
        { id: "ask", label: "Зөвшөөрөл, мэдэгдэлтэй болно", ask: "any other work, but it is possible with the employer's permission or after telling the employer" },
        { id: "rival", label: "Зөвхөн өрсөлдөх ажил", ask: "only work for a competitor or competing business, also if the employer may permit it" },
      ],
    },
  ],
  note: "Ажиллаж байх хугацаандаа ажилтан ажил олгогчийн тусгай зөвшөөрөлгүйгээр түүнтэй шууд өрсөлдсөн, давхацсан ажил эрхэлж болохгүй. Онцгой нөхцөл бүхий гэрээтэй бол өөр газар зэрэг ажиллахдаа зөвшөөрөл авна.",
  law: ["HT-42.2.4", "HT-57.2.1"],
  also: "давхар ажил зэрэг ажиллах хажуугаар",
  rules: [
    ...strict(SCOPE, {
      id: "any",
      level: "care",
      when: (f) => f.is("scope", "any"),
      title: "Ажиллаж байхад ямар ч өөр ажил хийхийг хориглож байна",
      explain: "Хуулиар ажилтан ажлын цагаас бусад цагт өөр ажил олгогчтой зэрэгцсэн гэрээ хийж болно. Онцгой нөхцөл бүхий гэрээтэй, эсвэл ижил төрлийн, өрсөлдөгч газарт ажиллах зэрэг тохиолдолд үндсэн ажил олгогчоосоо зөвшөөрөл авна, бусад үед мэдэгдэнэ. Бүрэн хориглох нь үүнээс өргөн.",
      advice: "Зөвшөөрөл авах, мэдэгдэхтэй нь хамт бичүүлээрэй.",
      text: (_, c) =>
        `${c.A.N} хөдөлмөр эрхлэлтийн харилцаа үргэлжилж байх хугацаанд ${c.B.g} тусгайлан зөвшөөрснөөс бусад тохиолдолд түүний үйл ажиллагаатай шууд өрсөлдсөн, давхацсан ажил, үйлчилгээ эрхлэхгүй. Ажлын цагаас бусад цагт өөр ажил олгогчтой хөдөлмөрийн гэрээ байгуулах бол хуульд заасны дагуу ${c.B.abl} зөвшөөрөл авна, эсхүл түүнд мэдэгдэнэ.`,
      law: ["HT-57.1", "HT-57.2", "HT-42.2.4"],
    }),
  ],
};

const PENALTY: Topic = {
  id: "penalty",
  label: "Зөрчвөл төлөх мөнгө",
  find: "Money to be paid for breaking this contract: a fine or fixed sum (торгууль, анз, алданги), giving back compensation or wages already received, paying for the damage, or a late fee for compensation that the employer pays late. One entry for each amount and each paying party. A clause that only says that there is no fine, and giving back training costs, do not belong here.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that must pay" },
    {
      id: "what",
      kind: "choice",
      label: "Юу төлөх",
      ask: "what must be paid",
      options: [
        { id: "fine", label: "Торгууль, тогтсон дүн", ask: "a fine, a penalty or a sum fixed in advance" },
        { id: "back", label: "Авсан мөнгөө буцаана", ask: "compensation, wages or bonuses already received are given back" },
        { id: "loss", label: "Учирсан хохирол", ask: "only the damage that was really caused" },
        { id: "late", label: "Олговор хоцорсны алданги", ask: "a late fee because the compensation is paid late" },
      ],
    },
    { id: "sum", kind: "money", label: "Тогтсон дүн", ask: "the fixed sum in төгрөг, if one is named" },
  ],
  note: "Өрсөлдөхгүй байх үүргээ биелүүлээгүй ажилтны төлөх торгуулийг хуульд тусгайлан заагаагүй. Ажилтны сахилгын шийтгэлд мөнгөн торгууль байхгүй.",
  law: ["HT-72.2", "HT-123.2"],
  also: "торгууль хохирол буцаах",
  rules: [
    ...strict(SCOPE, {
      id: "fine",
      level: "care",
      when: (f) => f.is("who", "a", "both") && f.is("what", "fine"),
      title: "Ажилтанд торгууль тооцохоор бичжээ",
      explain: (f, c) =>
        `${f.num("sum") ? `Гэрээнд ${group(f.num("sum")!)} төгрөг гэж бичсэн. ` : ""}Өрсөлдөхгүй байх үүргээ биелүүлээгүй ажилтны төлөх торгуулийг хуульд тусгайлан заагаагүй. Ажилтны сахилгын шийтгэлд мөнгөн торгууль байхгүй, ажиллаж байхдаа учруулсан хохирлыг ч бодит хэмжээгээр нь тооцдог. Иргэний хуулиар илт их торгуулийг шүүх багасгаж болно. ${
          mine(c) ? "Тиймээс ийм торгууль төлөх эсэх нь маргаантай ч бичигдсэн байвал танаас нэхэж болзошгүй." : "Тиймээс ийм торгуулийг нэхэхэд маргаан гарна."
        }`,
      advice: (_, c) => (mine(c) ? "Торгуулийг хасуулж, учирсан хохирлыг хуулийн дагуу тооцохоор засуулаарай." : "Торгуулийн оронд учирсан хохирлыг хуулийн дагуу тооцохоор бичээрэй."),
      text: (_, c) => damageText(c),
      law: ["HT-72.2", "HT-123.2", "HT-132.2", "232.8"],
    }),
    ...strict(SCOPE, {
      id: "back",
      level: "care",
      when: (f) => f.is("who", "a", "both") && f.is("what", "back"),
      title: "Авсан олговор, цалингаа буцааж төлөхөөр байна",
      explain: (_, c) =>
        `Олговор нь хориг үйлчилсэн сар бүрийн төлбөр. ${mine(c) ? "Хоригийг биелүүлсэн саруудынхаа олговрыг ч буцаавал тэр хугацаанд үнэгүй хязгаарлагдсан болно." : "Ажилтан хоригийг биелүүлсэн саруудын олговрыг буцааж авах нь хуулийн сар бүрийн олговрын шаардлагатай зөрчилдөж, маргаан гарна."} Ажилласан хугацааны цалин нь хийсэн ажлын хөлс.`,
      advice: "Зөвхөн хориг биелүүлээгүй хугацааны олговорт хамаарахаар засуулаарай.",
      text: (_, c) => `${c.A.N} үл өрсөлдөх үүргээ биелүүлээгүй хугацааны олговрыг ${c.B.n} олгохгүй. Үүргээ биелүүлсэн хугацааны олговор, ажилласан хугацааны цалин хөлсийг буцаан авахгүй.`,
      law: ["HT-72.4"],
    }),
  ],
};
function damageText(c: CheckCtx) {
  return `${c.A.N} энэ гэрээг зөрчиж хохирол учруулсан бол ${c.B.d} учирсан хохирлыг хуульд заасан хэмжээ, журмын дагуу нөхөн төлнө. Торгууль, алданги төлөхгүй.`;
}

const UNPAID: Topic = {
  id: "unpaid",
  label: "Олговор өгөхгүй бол яах",
  find: "What happens to the ban if the employer does not pay the compensation in time. One entry. A late fee alone belongs to the topic penalty.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Хориг яах",
      ask: "what happens to the ban",
      options: [
        { id: "free", label: "Ажилтан чөлөөлөгдөнө", ask: "the worker is then free of the ban, at once or after some days" },
        { id: "stays", label: "Хориг хэвээр", ask: "the worker must keep to the ban even if the compensation is not paid" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоног хүлээх", ask: "how many days the worker must wait before being free (a month is 30)" },
  ],
  note: "Нэг тал үүргээ биелүүлээгүй бол нөгөө тал нэмэлт хугацаа тогтоож, тэр хугацаанд биелүүлээгүй бол гэрээнээс татгалзаж болно гэж хуульд заасан.",
  law: ["225.1"],
  also: "олговор хоцрох чөлөөлөх",
  rules: [
    ...strict(SCOPE, {
      id: "stays",
      level: "care",
      when: (f) => f.is("then", "stays"),
      title: "Олговор өгөөгүй ч хориг хэвээр үлдэхээр байна",
      explain: (_, c) => `Хуулиар хориг үйлчлэх сар бүр ажил олгогч олговор олгодог. ${mine(c) ? "Олговроо аваагүй атлаа хүссэн ажлаа хийж чадахгүй сууж болзошгүй." : "Олговроо төлөөгүй атлаа хоригоо шаардвал маргаан гарна."}`,
      advice: "Олговор хоцорвол хоригоос чөлөөлөгдөх хоногийг бичүүлээрэй.",
      text: (_, c) => unpaidText(c),
      law: ["HT-72.4", "225.1"],
    }),
    ...strict(SCOPE, {
      id: "slow",
      level: "care",
      when: (f, c) => mine(c) && f.is("then", "free") && (f.num("days") ?? 0) > 30,
      title: "Олговроо нэг сараас удаан хүлээж байж чөлөөлөгдөхөөр байна",
      explain: (f) => `Гэрээнд ${f.num("days")} хоног гэж бичсэн. Хуулиар олговрыг сар бүр олгодог. Ийм удаан хүлээхээр бол бүтэн сарын олговроо аваагүй байхад ч хориг үргэлжилнэ.`,
      advice: "10–14 хоног болгуулаарай.",
      text: (_, c) => unpaidText(c),
      law: ["HT-72.4"],
    }),
  ],
  missing: {
    title: "Олговор өгөхгүй бол хориг дуусах эсэх нь бичигдээгүй",
    why: "Хөдөлмөрийн хуульд үүнийг тусгайлан заагаагүй. Ерөнхий журмаар бол ажил олгогчид нэмэлт хугацаа өгч шаардаад, үр дүн гараагүй үед л гэрээнээс татгалзаж болно. Гэрээндээ бичүүлбэл хэд хоног хүлээгээд чөлөөтэй ажиллаж болохоо мэднэ.",
    text: unpaidText,
    law: ["HT-72.4", "225.1"],
    words: ["чөлөөлөгд", "чөлөөлнө", "олговор олгоогүй", "олговрыг олгоогүй"],
    when: (c) => mine(c) && after(c) && !firm(c),
  },
};
function unpaidText(c: CheckCtx) {
  return `${c.B.N} олговрыг хугацаанд нь бүрэн олгоогүй бол ${c.A.n} 10 хоногийн нэмэлт хугацаа тогтоож бичгээр шаардана. Энэ хугацаанд бүрэн олгоогүй бол ${c.A.n} бичгээр мэдэгдэж энэ гэрээнээс татгалзан, үл өрсөлдөх үүргээс чөлөөлөгдөнө. Тэр өдөр хүртэлх олговрыг ${c.B.n} бүрэн олгоно.`;
}

const CLIENTS: Topic = {
  id: "clients",
  label: "Харилцагч, хамт олонтой ажиллах хориг",
  find: "A ban on serving or contacting the employer's customers or suppliers, or on hiring or inviting its workers, after the employment ends. One entry for customers and one for workers.",
  fields: [
    {
      id: "whom",
      kind: "choice",
      label: "Хэнтэй",
      ask: "with whom the worker may not deal",
      options: [
        { id: "clients", label: "Харилцагч, нийлүүлэгчтэй", ask: "customers, clients, partners or suppliers" },
        { id: "staff", label: "Хамт олонтой", ask: "workers of the employer" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", max: 365, label: "Хэдэн сар", ask: "the number of months after the employment ends (a year is 12); empty if no time is named" },
    {
      id: "until",
      kind: "choice",
      label: "Хэзээ дуусах",
      ask: "how the end is set when no number of months or years is named; empty if a number is named or nothing is said",
      options: [
        { id: "same", label: "Үндсэн хоригтой хамт", ask: "as long as the ban on competing lasts (дээрх хугацаанд, хоригийн хугацаанд)" },
        { id: "open", label: "Хугацаагүй", ask: "for ever or without a limit of time (хугацаагүй, хэзээ ч)" },
      ],
    },
  ],
  note: "Хуульд харилцагч, хамт олонтой холбоотой хоригийг тусгайлан заагаагүй. Харин ажлаас гарсны дараа өрсөлдөхгүй байх хориг нэг жилээс хэтрэхгүй.",
  law: ["HT-72.3"],
  also: "харилцагч үйлчлүүлэгч ажилчид авч явах",
  rules: [
    ...strict(SCOPE, {
      id: "long",
      level: "care",
      when: (f) => f.is("whom", "clients") && !f.is("until", "same") && (f.none("months") || (f.num("months") ?? 0) > 12),
      title: (f) => (f.is("until", "open") ? "Харилцагчтай ажиллахгүй байх хоригт хугацаа алга" : f.none("months") ? "Харилцагчтай ажиллахгүй байх хугацааг бичээгүй" : "Харилцагчтай ажиллахгүй хугацаа нэг жилээс урт"),
      explain: "Хуульд харилцагчийн хоригийг тусад нь заагаагүй. Гэхдээ харилцагчид үйлчлэхийг хориглох нь ихэнхдээ өрсөлдөхийг хориглосонтой адил үр дагавартай. Өрсөлдөхгүй байх хориг ажлаас гарснаас хойш нэг жилээс хэтрэхгүй, олговортой байдаг тул үүнээс урт, хугацаагүй бичвэл маргаан гарна.",
      advice: "Үндсэн хоригтой ижил хугацаатай болгуулж, зөвхөн ажилтны өөрөө ажиллаж байсан харилцагчаар хязгаарлуулаарай.",
      text: (_, c) => `${c.A.N} үл өрсөлдөх хугацаанд өөрийн хариуцаж байсан ${c.B.g} харилцагчид өрсөлдөх бараа, үйлчилгээ санал болгохгүй. Энэ үүрэг үл өрсөлдөх хугацаа дуусахад дуусгавар болно.`,
      law: ["HT-72.1", "HT-72.3", "HT-72.4"],
    }),
  ],
};

const SECRET: Topic = {
  id: "secret",
  label: "Нууц хадгалах",
  find: "The worker's duty to keep the employer's information secret, during or after the employment. One entry. Secrets named only as the reason for the ban belong to the topic reason.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг нууц гэсэн",
      ask: "what must be kept secret",
      options: [
        { id: "named", label: "Нэрлэсэн мэдээлэл", ask: "named kinds of information, or what a named list or rule calls secret" },
        { id: "all", label: "Бүх мэдээлэл", ask: "all information about the employer, or secrets in general without saying what they are" },
      ],
    },
  ],
  note: "Ажлын явцад мэдсэн байгууллагын нууцыг задруулахгүй байх үүрэг хориг дууссанаар зогсохгүй.",
  law: ["L102-5#2", "L102-7#2"],
  also: "нууц задруулах мэдээлэл",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f) => f.is("what", "all"),
      title: "Юу нууц болох нь тодорхой бичигдээгүй",
      explain: (_, c) =>
        `Хуулиар байгууллага өөрөө нууцалж хамгаалсан, задарвал хууль ёсны ашиг сонирхолд нь хор учруулж болох мэдээллийг нууцдаа хамааруулж болно. ${mine(c) ? "«Бүх мэдээлэл» гэвэл нийтэд ил зүйл, мэргэжлийн туршлагаа хэлсэн ч танаас нэхэл гарч болзошгүй." : "«Бүх мэдээлэл» гэвэл аль нь нууц байсныг маргаанд харуулахад хэцүү."}`,
      advice: "Нууц мэдээллийг жагсаалтаар нэрлэж, нийтэд ил болсон мэдээлэл хамаарахгүй гэж бичүүлээрэй.",
      text: (_, c) => `${secretText(c)} Нийтэд ил болсон мэдээлэл, ${c.A.g} мэргэжлийн мэдлэг, ур чадвар үүнд хамаарахгүй.`,
      law: ["L102-3#2", "L102-5#2"],
    },
  ],
};

const END: Topic = {
  id: "end",
  label: "Хоригийг эрт дуусгах",
  find: "Who may lift the ban or cancel this contract before its time, or stop paying the compensation. One entry for each party. Being freed because the compensation was not paid belongs to the topic unpaid.",
  fields: [
    { id: "who", kind: "who", label: "Хэн", ask: "the party that may do it" },
    {
      id: "what",
      kind: "choice",
      label: "Юу хийж болох",
      ask: "what that party may do",
      options: [
        { id: "free", label: "Дангаараа цуцална", ask: "cancel the contract or lift the ban alone, so that the ban and the compensation both end" },
        { id: "pick", label: "Гарах үед нь шийднэ", ask: "decide only when the employment ends whether the ban applies at all" },
        { id: "stop", label: "Олговроо зогсооно, хориг үлдэнэ", ask: "stop or hold back the compensation while the ban goes on" },
        { id: "agree", label: "Хоёр тал тохиролцоно", ask: "end it only by agreement of both parties" },
      ],
    },
    { id: "notice", kind: "count", unit: "хоног", label: "Хэд хоногийн өмнө мэдэгдэх", ask: "days of advance notice (a month is 30); 0 if it says at once or without notice" },
  ],
  note: "Хоригийг нэг тал дангаараа эрт дуусгах талаар хөдөлмөрийн хуульд тусгайлан заагаагүй. Гэрээг өөрчлөхдөө талууд харилцан тохиролцоно.",
  law: ["HT-72.4", "HT-52.1"],
  also: "цуцлах чөлөөлөх зогсоох",
  rules: [
    ...strict(SCOPE, {
      id: "stop",
      level: "limit",
      when: (f) => f.is("who", "b", "both") && f.is("what", "stop"),
      title: "Хориг үлдээд, олговор нь зогсож болохоор байна",
      explain: `Хориг үйлчлэх хугацаанд олговрыг сар бүр олгоно гэж хуульд заасан. Хоригийг үлдээгээд олговрыг нь зогсоох нь үүнд нийцэхгүй. ${VOID}`,
      advice: "Олговор зогсвол хориг ч дуусна гэж засуулаарай.",
      text: (_, c) => releaseText(c),
      law: ["HT-72.4", "HT-12.3"],
    }),
    ...strict(SCOPE, {
      id: "free",
      level: "care",
      when: (f, c) => mine(c) && f.is("who", "b", "both") && f.is("what", "free") && (f.none("notice") || f.num("notice")! < 30),
      title: "Ажил олгогч хоригийг хүссэн үедээ цуцалж, олговрыг зогсоож болохоор байна",
      explain: "Хориг дуусах нь танд сайн ч олговор гэнэт тасарна. Өөр санал татгалзаад, олговортоо найдаж байсан бол орлогогүй үлдэж болзошгүй.",
      advice: "Ядаж 30 хоногийн өмнө мэдэгдэж, тэр хүртэлх олговрыг бүрэн өгөхөөр бичүүлээрэй.",
      text: (_, c) => releaseText(c),
      law: ["HT-72.4"],
    }),
    ...strict(SCOPE, {
      id: "pick",
      level: "care",
      when: (f) => f.is("who", "b", "both") && f.is("what", "pick"),
      title: "Хориг үйлчлэх эсэхийг ажлаас гарах үед нь шийдэхээр байна",
      explain: (_, c) => (mine(c) ? "Ажлаасаа гарах хүртлээ хаана ажиллаж болохоо мэдэхгүй тул дараагийн ажлаа төлөвлөхөд хэцүү. Хуулиар хоригийн нөхцөлийг гэрээнд урьдчилж тусгадаг." : "Хуулиар хоригийн нөхцөлийг гэрээнд тусгадаг. Дараа нь дангаараа шийдсэн хоригийг ажилтан зөвшөөрөхгүй, маргаан гарна."),
      advice: "Хориг үйлчлэх эсэхийг одоо тохирч бичүүлээрэй.",
      text: (_, c) => termText(c),
      law: ["HT-72.1", "HT-72.2"],
    }),
    ...strict(SCOPE, {
      id: "loose",
      level: "care",
      when: (f, c) => !mine(c) && f.is("who", "a", "both") && f.is("what", "free"),
      title: "Ажилтан хоригийг дангаараа цуцалж болохоор байна",
      explain: "Ажилтан гарахынхаа өмнө, эсвэл дараа нь цуцлаад өрсөлдөгчид ажиллаж болох тул хориг танд хамгаалалт болохгүй.",
      advice: "Хоригийг хоёр тал тохиролцож, эсвэл олговор төлөөгүй үед л дуусгахаар засаарай.",
      text: (_, c) => `Үл өрсөлдөх үүргийг хугацаанаас нь өмнө талууд харилцан тохиролцож, бичгээр дуусгавар болгоно. ${unpaidText(c)}`,
      law: ["HT-52.1", "225.1"],
    }),
  ],
};
function releaseText(c: CheckCtx) {
  return `${c.B.N} ${c.A.acc} үл өрсөлдөх үүргээс хугацаанаас нь өмнө чөлөөлөх бол 30-аас доошгүй хоногийн өмнө бичгээр мэдэгдэж, чөлөөлөх өдөр хүртэлх олговрыг бүрэн олгоно. Үл өрсөлдөх үүрэг үйлчилж байх хугацаанд олговрыг зогсоохгүй.`;
}

const TELL: Topic = {
  id: "tell",
  label: "Шинэ ажлаа мэдэгдэх, зөвшөөрөл авах",
  find: "A duty of the worker, after the employment ends, to tell the former employer about a new job or business, to ask its permission, or to show the new contract or wage. One entry per duty.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар үүрэг",
      ask: "what the worker must do",
      options: [
        { id: "name", label: "Ажлаа мэдэгдэнэ", ask: "only tell where he or she works or what the work is" },
        { id: "ask", label: "Ажил бүрд зөвшөөрөл авна", ask: "get permission before any new job or business" },
        { id: "doubt", label: "Эргэлзээтэй үед асууна", ask: "ask or get permission only for competing or doubtful work" },
        { id: "show", label: "Шинэ гэрээ, цалингаа үзүүлнэ", ask: "hand over or show the new contract, the wage or the tax or insurance record" },
      ],
    },
  ],
  note: "Хуулиар хориг зөвхөн шууд өрсөлдөх ажилд хамаардаг. Бусад ажилдаа хуучин ажил олгогчоосоо зөвшөөрөл авахыг шаардсан заалт тэнд алга.",
  law: ["HT-72.1"],
  also: "шинэ ажил мэдэгдэх зөвшөөрөл",
  rules: [
    ...strict(SCOPE, {
      id: "ask",
      level: "care",
      when: (f) => f.is("what", "ask"),
      title: "Гарсны дараа ямар ч ажилд орохдоо зөвшөөрөл авахаар байна",
      explain: (_, c) =>
        `Хуулиар хориг зөвхөн ажил олгогчтой шууд өрсөлдөх ажилд хамаардаг. ${mine(c) ? "Бүх ажилдаа зөвшөөрөл авахаар бол өрсөлдөөнгүй ажилд орохыг тань ч саатуулж болзошгүй." : "Өрсөлдөөнгүй ажилд ч зөвшөөрөл шаардвал маргаан гарна."}`,
      advice: "Зөвхөн эргэлзээтэй үед асууж, тогтоосон хоногт хариу өгөхгүй бол зөвшөөрсөнд тооцохоор засуулаарай.",
      text: (_, c) =>
        `${c.A.N} эрхлэх гэж байгаа ажил нь үл өрсөлдөх үүрэгт хамаарах эсэх эргэлзээтэй бол ${c.B.abl} бичгээр асууна. ${c.B.N} 5 хоногийн дотор бичгээр хариулна. Энэ хугацаанд хариулаагүй бол тухайн ажлыг зөвшөөрсөнд тооцно.`,
      law: ["HT-72.1", "42.9"],
    }),
    {
      id: "show",
      level: "care",
      when: (f) => f.is("what", "show"),
      title: "Шинэ ажлынхаа гэрээ, цалинг хуучин ажил олгогчид үзүүлэхээр байна",
      explain: (_, c) => (mine(c) ? "Шинэ ажлын гэрээ, цалин бол таны болон шинэ ажил олгогчийн тань мэдээлэл. Хаана, ямар ажил хийж байгаагаа хэлэхэд л хориг биелүүлж байгаа нь мэдэгдэнэ." : "Шинэ ажлын гэрээ, цалин нь ажилтны болон өөр ажил олгогчийн мэдээлэл. Хориг биелж байгааг мэдэхэд хаана, ямар ажил хийж байгааг нь мэдэх нь хангалттай."),
      advice: "Зөвхөн ажил олгогчийн нэр, хийж байгаа ажлаа мэдэгдэхээр засуулаарай.",
      text: (_, c) => `${c.A.N} үл өрсөлдөх хугацаанд шинэ ажилд орсон, үйл ажиллагаа эхэлсэн бол 7 хоногийн дотор шинэ ажил олгогчийн нэр, эрхлэх ажлаа ${c.B.d} бичгээр мэдэгдэнэ. Цалин хөлс, гэрээний нөхцөлөө мэдэгдэх үүрэггүй.`,
    },
  ],
};

const ENDED: Topic = {
  id: "ended",
  label: "Ямар шалтгаанаар гарахад үйлчлэх",
  find: "In which cases of leaving the ban applies: whatever the reason, also when the employer dismisses the worker or cuts the job, or only in some cases. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Аль тохиолдолд",
      ask: "when the ban applies",
      options: [
        { id: "any", label: "Ямар ч шалтгаанаар гарсан", ask: "whatever the reason or whoever ends the employment" },
        { id: "some", label: "Зөвхөн зарим тохиолдолд", ask: "only if the worker leaves by own wish or is dismissed for a breach, or not if the job is cut" },
      ],
    },
  ],
  note: "Хуульд хоригийг ажлаас ямар шалтгаанаар гарснаас хамааруулж ялгаагүй.",
  law: ["HT-72.1"],
  also: "цомхотгол халагдах гарах шалтгаан",
  rules: [
    ...strict(SCOPE, {
      id: "any",
      level: "care",
      when: (f, c) => mine(c) && f.is("how", "any"),
      title: "Цомхотголд орж гарсан ч хориг үйлчлэхээр байна",
      explain: "Хуульд хоригийг ажлаас гарсан шалтгаанаар ялгаагүй тул ийм заалт хийж болно. Гэхдээ орон тоо цөөрсөн, компани татан буугдсан зэрэг таны буруугүй үед ч мэргэжлээрээ ажил олоход саад болно.",
      advice: "Ажил олгогчийн шалтгаанаар ажлаас гарсан бол хориг үйлчлэхгүй гэж нэмүүлээрэй.",
      text: (_, c) => `${c.B.N} татан буугдсан, ажлын байр хасагдсан, орон тоо цөөрсөн үндэслэлээр хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсон бол үл өрсөлдөх үүрэг ${c.A.d} хамаарахгүй.`,
      law: ["HT-72.1", "HT-80.1.1"],
    }),
  ],
};

const OTHERS: Topic = {
  id: "others",
  label: "Гэр бүл, хувьцаанд хамаарах хориг",
  find: "The ban after the employment also covers the worker's family or relatives, or holding shares in, lending to, advising or helping a competitor. One entry per case.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг хориглосон",
      ask: "what is also forbidden",
      options: [
        { id: "kin", label: "Гэр бүл, хамаатны хүн ажиллахыг", ask: "the husband, wife, family or relatives may not compete or work for a competitor" },
        { id: "shares", label: "Хувьцаа, хувь эзэмшихийг", ask: "the worker may not hold shares or a part in a competitor" },
        { id: "help", label: "Зөвлөх, туслах, зээл өгөхийг", ask: "the worker may not advise, help or finance a competitor" },
      ],
    },
  ],
  note: "Хуулиар өрсөлдөгчид ажиллахгүй, өөрөө өрсөлдөх ажил эрхлэхгүй байх үүргийг ажилтан өөрөө хүлээнэ.",
  law: ["HT-72.1"],
  also: "эхнэр нөхөр хамаатан хувьцаа зөвлөх",
  rules: [
    ...strict(SCOPE, {
      id: "kin",
      level: "care",
      when: (f) => f.is("what", "kin"),
      title: "Хоригийг гэр бүлийн хүнд ч хамааруулжээ",
      explain: (_, c) => `Хуулиар энэ үүргийг ажилтан өөрөө хүлээнэ. Гэрээнд гарын үсэг зураагүй эхнэр, нөхөр, хамаатан энэ гэрээгээр үүрэг хүлээхгүй. ${mine(c) ? "Гэтэл тэдний ажлаас болж танаас мөнгө нэхэхээр ойлгогдож болзошгүй." : "Тиймээс тэдний ажлаас болж ажилтнаас нэхэхэд маргаан гарна."}`,
      advice: "Гэр бүл, хамаатантай холбоотой хэсгийг хасуулаарай.",
      text: (_, c) => `Үл өрсөлдөх үүргийг зөвхөн ${c.A.n} өөрөө хүлээнэ. Гэр бүлийн гишүүд, төрөл садангийнх нь ажил, үйл ажиллагаанд энэ үүрэг хамаарахгүй.`,
      law: ["HT-72.1"],
    }),
    ...strict(SCOPE, {
      id: "shares",
      level: "care",
      when: (f, c) => mine(c) && f.is("what", "shares"),
      title: "Өрсөлдөгчийн хувьцаа эзэмшихийг ч хориглож байна",
      explain: "Хуульд хориглож болох зүйлийг өрсөлдөгчид ажиллах, өөрөө өрсөлдөх үйл ажиллагаа эрхлэх гэж заасан. Биржээс нээлттэй компанийн хувьцаа авч, удирдлагад нь оролцохгүй байх нь үүнээс өөр.",
      advice: "Нээлттэй компанийн хувьцааг удирдлагад нь оролцохгүйгээр эзэмшиж болно гэж нэмүүлээрэй.",
      text: (_, c) => `${c.A.N} нээлттэй хувьцаат компанийн хувьцааг биржийн арилжаагаар авч эзэмших нь тухайн компанид ажиллахгүй, удирдлагад нь оролцохгүй бол үл өрсөлдөх үүргийг зөрчсөнд тооцогдохгүй.`,
      law: ["HT-72.1"],
    }),
  ],
};

const ANNEX: Topic = {
  id: "annex",
  label: "Дагалдах жагсаалт, журам",
  find: "Other papers that decide what this contract means: a list of competitors, a list or rule of secrets, internal rules, annexes. One entry. That this contract itself is an annex of the employment contract does not belong here.",
  note: "Ажил олгогч нууц хадгалах, нууцтай харьцах журам баталж болно гэж хуульд заасан.",
  law: ["HT-74.2"],
  also: "жагсаалт журам хавсралт",
  rules: [
    {
      id: "read",
      level: "care",
      when: () => true,
      title: "Гэрээнд жагсаалт, журам зэрэг өөр бичиг дагалдана",
      explain: (_, c) => (mine(c) ? "Хэн өрсөлдөгч болох, юу нууц болох нь тэр бичигт байж болно. Дараа нь өөрчилсөн, нэмсэн нэр танд гэнэтийн хязгаар болно." : "Хэн өрсөлдөгч болох, юу нууц болохыг тэр бичгээр тайлбарлах тул ажилтан танилцсан гэдгийг харуулах хэрэгтэй."),
      advice: (_, c) => (mine(c) ? "Тэр бичгийг уншиж, хуудас бүрд хоёр тал гарын үсэг зурж, нэг хувийг өөртөө аваарай." : "Бичгийг гэрээнд хавсаргаж, ажилтнаар гарын үсэг зуруулаарай."),
    },
  ],
};

export const NONCOMPETE: CheckDef = {
  key: "noncompete",
  what: "An agreement that a worker will not compete with the employer after the employment ends: will not work for a competitor or run a competing business for some time (үл өрсөлдөх, өрсөлдөхгүй байх гэрээ). It is a separate contract or an annex of the employment contract. Not the employment contract itself, and not a contract that only protects secrets (нууц хадгалах).",
  topics: [
    WORKER,
    PRICE,
    TERM,
    AREA,
    ACTIVITY,
    REASON,
    DURING,
    PENALTY,
    UNPAID,
    CLIENTS,
    SECRET,
    END,
    TELL,
    ENDED,
    OTHERS,
    labourChange(SCOPE),
    labourPapers(SCOPE),
    labourCurrency(SCOPE),
    ANNEX,
    labourDispute(SCOPE),
  ],
  // Өөр хүнд шилжүүлэх, сунгах, хариуцлагаас чөлөөлөх, эрт болих ерөнхий дүрэм Иргэний хуулийн бараа, үйлчилгээний гэрээнд зориулсан
  without: ["refund", "liability", "assign", "locked", "renew"],
  before: [
    { text: "Хөдөлмөрийн гэрээгээ гаргаж ирээд «онцгой нөхцөл бүхий» гэсэн эсэхийг, огноо, дугаарыг нь энэ гэрээтэй тулгаарай. Ийм нэртэй ч ажилтан удирдлагын түвшинд ажилладаггүй, өмчлөгчийн эрхийг хэрэгжүүлдэггүй бол хориг маргаантай болно.", law: ["HT-72.1", "HT-65.1"] },
    { text: "Энэ тохиролцоог хийх албагүй: хуулиар зөвхөн харилцан тохиролцож байгуулна. Хоригийн хугацаанд ямар ажил хийх, олговор амьжиргаанд хүрэх эсэхээ бодоорой.", law: ["HT-72.1"], only: "a" },
    { text: "Сүүлийн сарын цалингийн задаргаагаа авч хадгалаарай. Сарын олговрыг хамгийн сүүлийн сарын цалин хөлснөөс боддог.", law: ["HT-72.4"], only: "a" },
    { text: "Олговрын зардлаа урьдчилж тооцоолоорой. Хориг үйлчлэх сар бүр сүүлийн сарын цалин хөлсний талаас доошгүйг төлнө.", law: ["HT-72.4"], only: "b" },
    { text: "Ажилтан нь компанийн гүйцэтгэх захирал бол компанийн өмнөөс төлөөлөн удирдах зөвлөлийн дарга, зөвлөлгүй бол хувьцаа эзэмшигчдийн хурлын дарга гарын үсэг зурна.", law: ["L310-83.7"] },
  ],
};
