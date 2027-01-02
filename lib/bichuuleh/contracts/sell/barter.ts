import { YES, equalParts, penaltyQuestions, rows } from "@/lib/bichuuleh/contracts/common";
import { notaryChange } from "@/lib/bichuuleh/contracts/sell/shared-estate";
import { CAR, COPIES, FLAT, HERD, HOUSE, LAND, LIST_HINT, LIST_INTRO, NOTARY_STEP, PLOT_HELD, PLOT_OTHER, PLOT_OWN, PLOT_STOP, RIGHT, RIGHT_STOP, THINGS, bigDeal, consentPaper, handLines, isLanded, isListed, isReal, said, signerClause, signerField, thingFields, thingText } from "@/lib/bichuuleh/contracts/sell/shared-goods";
import { askChoice, askCount, askDate, askMoney, askYesNo, contract, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { CONTACT, extras, liability, type Extra } from "@/lib/bichuuleh/kit/parts";
import { otherWord } from "@/lib/bichuuleh/kit/words";
import { BLANK_DATE, LINE, dayMn, mnt, mntWords, percent } from "@/lib/bichuuleh/text";
import type { ClauseSource, DraftQuestion, Note, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Арилжааны гэрээ (Иргэний хууль 274–275): эд хөрөнгийг эд хөрөнгөөр солино.
 *  - Тал бүр өгч байгаа зүйлийн худалдагч, авч байгаа зүйлийн худалдан авагч (274.2); худалдааны дүрэм (243–264) хоёр талд үйлчилнэ (274.3).
 *  - Үнэ нь зөрвөл зөрүүг мөнгөөр тооцож болно (275.1). Хямд зүйл өгч байгаа тал төлнө; дараа, хувааж төлбөл зээлээр худалдах дүрэм (262–264).
 *  - Нэг нь байр, газар бол гэрээг нотариатаар гэрчлүүлж, бүртгүүлнэ (109.2, 110.1, L400-7.3). Хөдлөх зүйл түүнээс түрүүлж эзэн солихгүй байхаар тохирно (111.1).
 *  - Актад бичсэн доголдлыг мэдсээр хүлээн авсан тал шаардах эрхээ алддаг (255.1.1) тул тийм доголдлыг яаж арилгахыг гэрээнд өөрт нь заана (253.1, 254.1).
 *  - Хэрэглэгчийн хууль (HEHT) зөвхөн нэг тал нь ийм зүйл зардаг бизнестэй, нөгөө нь иргэн байхад үйлчилнэ. Хоёр компани солилцвол үйлчлэхгүй.
 *  - Хүүхдийн хэсгийг эцэг, эхийн хэрэгцээнд шилжүүлэхгүй (L17438692438732-34.3) тул түүнийг хариуд нь авах байр, газарт бүртгүүлнэ.
 *  - Малыг шилжүүлэх гэрээнд нэг бүрчилсэн бүртгэл, гарал үүслийн гэрчилгээ хэрэгтэй (L313-7.1.4, 9.2, 9.3).
 */
export const FIRST = "Нэгдүгээр тал";
export const SECOND = "Хоёрдугаар тал";
export const OWN = "Ганцаараа эзэн";
export const JOINT = "Гэр бүлийн, эсвэл өөр хүнтэй дундын";
export const FIRM = "Компани, байгууллагын өмч";
export const WARD = "Хүүхдийн, асрамжид байгаа хүний өмч";
export const STATE = "Төрийн, орон нутгийн өмч";
export const WORK = "Ажил, үйлчилгээ";
export const ALSO_NO = "Үгүй";
export const ALSO_A = "Нэгдүгээр тал нэмж өгнө";
export const ALSO_B = "Хоёрдугаар тал нэмж өгнө";
export const FREE = "Үгүй, хоёулаа чөлөөтэй";
export const RENTED = "Хүн түрээсэлж, хөлсөлж байгаа";
export const PLEDGED = "Зээлийн барьцаанд байгаа";
export const DISPUTED = "Маргаантай, эсвэл битүүмжлэгдсэн";
export const PAY = "Тийм, хямд зүйл өгсөн тал мөнгө нэмнэ";
export const EVEN = "Үгүй, тэнцүүд тооцно";
export const AT_SIGN = "Гэрээ хийх өдрөө";
export const AT_SWAP = "Зүйлээ хүлээж авах өдрөө";
export const AFTER = "Хүлээж авснаас хэд хоногийн дараа";
export const PARTS = "Сар бүр хувааж";
export const OWN_AFTER = "Бүрэн төлж дуустал өгсөн тал эзэн хэвээр";
export const OWN_NOW = "Зөрүүг хүлээхгүй, солилцоход шинэ эзэнтэй";
export const TODAY = "Гэрээ хийх өдрөө хоёулаа";
export const ONE_DAY = "Дараа, нэг өдөр хоёулаа";
export const SPLIT = "Өөр өөр өдөр";
export const PLATE_WITH = "Дугаар нь машинтай хамт шилжинэ";
export const PLATE_KEEP = "Машинаа өгсөн тал дугаараа авч үлдэнэ";
export const SHOP_NONE = "Үгүй";
export const SHOP_A = "Нэгдүгээр тал ийм зүйл зардаг бизнестэй";
export const SHOP_B = "Хоёрдугаар тал ийм зүйл зардаг бизнестэй";
export const SHOP_BOTH = "Хоёулаа ийм зүйл зардаг бизнестэй";
export const WARRANTY = "Тал бүр өгсөн зүйлдээ баталгаа өгнө";
export const AS_IS = "Одоо байгаа байдлаар нь, дараа нь хариуцахгүй";
export const BY_LAW = "Тусгайлан тохирохгүй, хуулиараа";
export const EACH = "Тал бүр авч байгаа зүйлийнхээ зардлыг";
export const HALF = "Бүх зардлыг тэнцүү хувааж";

type K = "a" | "b";
type Get = (id: string) => string | undefined;
const SIDES: K[] = ["a", "b"];
const up = (k: K) => (k === "a" ? "A" : "B");
const flip = (k: K): K => (k === "a" ? "b" : "a");
const kindOf = (get: Get, k: K) => get(`give${up(k)}`);
const plotOf = (get: Get, k: K) => get(`plot${up(k)}`);
const realOf = (get: Get, k: K) => isReal(kindOf(get, k));
const anyReal = (get: Get) => SIDES.some((k) => realOf(get, k));
const bothReal = (get: Get) => SIDES.every((k) => realOf(get, k));
/** Гол зүйлээсээ гадна машин, мал, эд зүйл нэмж өгч байгаа тал, нэмж өгөх зүйлийн төрөл */
const also = (get: Get): [K, string] | undefined => {
  const [side, kind] = [get("also"), get("alsoKind")];
  return kind && (side === ALSO_A || side === ALSO_B) ? [side === ALSO_A ? "a" : "b", kind] : undefined;
};
const adds = (get: Get, k: K) => also(get)?.[0] === k;
/** Нэмж өгөх малыг тухайн талын жагсаалтад, жагсаалтгүй бол өөрт нь зориулсан хавсралтад бичнэ */
const addsHerd = (get: Get, k: K) => adds(get, k) && also(get)![1] === HERD;
const herdList = (get: Get, k: K) => (isListed(kindOf(get, k)) ? `list${up(k)}` : "listAlso");
/** Жагсаалттай тал бүр, жагсаалтынх нь түлхүүр */
const listsOf = (get: Get) => SIDES.filter((k) => isListed(kindOf(get, k)) || addsHerd(get, k)).map((k) => [k, herdList(get, k)] as const);
const ALSO_WORD: Record<string, string> = { [CAR]: "машин", [HERD]: "мал", [THINGS]: "эд зүйл" };
const ALSO_ACC: Record<string, string> = { [CAR]: "машиныг", [HERD]: "малыг", [THINGS]: "эд зүйлийг" };
/** Талын өгч байгаа бүх зүйлийн төрөл */
const gives = (get: Get, k: K, ...kinds: string[]) => [kindOf(get, k) ?? "", ...(adds(get, k) ? [also(get)![1]] : [])].some((x) => kinds.includes(x));
const anyKind = (get: Get, ...kinds: string[]) => SIDES.some((k) => gives(get, k, ...kinds));
/** Хөдлөх зүйл огт солилцохгүй эсэх */
const onlyReal = (get: Get) => bothReal(get) && !also(get);
const ownerOf = (get: Get, k: K) => get(`owner${up(k)}`);
const anyOwner = (get: Get, owner: string) => SIDES.some((k) => ownerOf(get, k) === owner);
/** Байр, газар нь дундын өмч бөгөөд эздийн дунд хүүхэд байж болох эсэх */
const jointReal = (get: Get, k: K) => ownerOf(get, k) === JOINT && realOf(get, k);
const kidShare = (get: Get) => SIDES.some((k) => jointReal(get, k)) && get("kid") === YES;
/** Талын өгч байгаа бүх зүйлийн нийт үнэ */
const worth = (get: Get, k: K) => Number(get(`value${up(k)}`) ?? 0) + (adds(get, k) ? Number(get("alsoValue") ?? 0) : 0);
/** Нэгдүгээр талын өгөх нь хэдэн төгрөгөөр илүү үнэтэй вэ; хасах бол хямд */
const gap = (get: Get) => worth(get, "a") - worth(get, "b");
const pays = (get: Get) => get("diff") === PAY && gap(get) !== 0;
/** Зөрүүг хямд зүйл өгсөн тал төлнө */
const payer = (get: Get): K => (gap(get) > 0 ? "b" : "a");
const later = (get: Get) => pays(get) && [AFTER, PARTS].includes(get("diffPay") ?? "");
/** Зөрүүг бүрэн төлтөл хөдлөх зүйлийг өгсөн тал эзэн хэвээр байх эсэх */
const keepsTitle = (get: Get) => later(get) && !realOf(get, flip(payer(get))) && get("title") === OWN_AFTER;
/** Зөвхөн нэг тал нь ийм зүйл зардаг бизнестэй, нөгөө нь байгууллага биш бол нөгөө нь хэрэглэгч байж болно: засвар хоцорсны алдангийг хууль өөрөө тогтоосон (HEHT-10.4, 15.2) */
const shopSells = (get: Get) => (get("shop") === SHOP_A && ownerOf(get, "b") !== FIRM) || (get("shop") === SHOP_B && ownerOf(get, "a") !== FIRM);
/** Бизнесийнхээ хүрээнд солилцож байгаа тал: авсан зүйлээ нэн даруй шалгах үүрэгтэй (255.1.2) */
const trades = (get: Get, k: K) => ownerOf(get, k) === FIRM || get("shop") === SHOP_BOTH || get("shop") === (k === "a" ? SHOP_A : SHOP_B);
/** Зургаан сар, хоногоор: үүнээс богино баталгаа хэрэглэгчид хуулиар олгосон хугацааг (HEHT-5.3) бууруулж болохгүй */
const HALF_YEAR = 184;
const shortWarranty = (get: Get) => shopSells(get) && get("after") === WARRANTY && Number(get("warrantyDays") ?? 0) < HALF_YEAR;
const who = (c: Ctx, k: K) => (k === "a" ? c.A : c.B);
const NEXT = otherWord("Нөгөө тал");
/** Тайлбарт: уншиж байгаа хүн «та», нөгөөх нь «нөгөө тал» */
const tell = (t: Tell, k: K) => (t.me(k) ? (k === "a" ? t.a : t.b) : NEXT);
const mine = (get: Get, k: K) => get("side") === (k === "a" ? FIRST : SECOND);
/** Асуулт дээр «таны», «нөгөө талын» гэж хэлнэ */
const voice = (q: DraftQuestion, k: K, label: (whose: "me" | "other") => string, help: (get: Get) => string | undefined = () => q.help): DraftQuestion => ({
  ...q,
  ask: (get) => {
    const h = help(get);
    return { label: label(mine(get, k) ? "me" : "other"), ...(h ? { help: h } : {}) };
  },
});

const KINDS = [FLAT, HOUSE, LAND, CAR, HERD, THINGS, RIGHT, WORK];
/** Арилжаагаар зөвхөн хөрөнгө солилцоно (274.1) */
const WORK_STOP = {
  is: WORK,
  message: "Энэ гэрээгээр зөвхөн эд хөрөнгийг эд хөрөнгөөр солино. Эд зүйлээ өгөөд ажил, үйлчилгээ авах бол эхний алхамд буцаж «Өөр гэрээ»-г сонгоорой. Тэнд хэн ямар ажил хийж, хариуд нь юу өгөхийг бичнэ.",
};
const thingQuestions = (k: K): DraftQuestion[] => {
  const [K_, N, G] = [up(k), k === "a" ? FIRST : SECOND, k === "a" ? "Нэгдүгээр талын" : "Хоёрдугаар талын"];
  return [
    voice(askChoice(`give${K_}`, `${N} юу өгөх вэ?`, `${G} өгөх зүйл`, KINDS, { stop: [RIGHT_STOP, WORK_STOP], help: "Хэд хэдэн зүйл өгөх бол хамгийн үнэтэйг нь сонгоорой, нэмж өгөхийг нь дараа асууна. Байр, гаражаа хамт өгөх бол хаяг, бүртгэлийн дугаарыг хоёуланг нь бичнэ. Гэрчилгээ нь гараагүй, захиалгын байранд энэ гэрээ тохирохгүй." }), k, (w) => (w === "me" ? "Та юу өгөх вэ?" : "Нөгөө тал юу өгөх вэ?")),
    voice(
      askChoice(`plot${K_}`, `${G} байшингийн доорх газар ямар эрхтэй вэ?`, `${G} байшингийн газар`, [PLOT_OWN, PLOT_HELD, PLOT_OTHER], { showIf: [when(`give${K_}`, HOUSE)], stop: PLOT_STOP, help: "Өмчилсөн газар байшинтайгаа хамт шилжинэ. Эзэмших эрхтэй газрыг тусдаа гэрээгээр, газрын албаар дамжуулж шилжүүлдэг." }),
      k,
      (w) => (w === "me" ? "Таны байшингийн доорх газар ямар эрхтэй вэ?" : "Нөгөө талын байшингийн доорх газар ямар эрхтэй вэ?"),
    ),
  ];
};
const OWNER_HELP = "Гэрлэснээс хойш олсон, авсан зүйл нэг хүний нэр дээр байсан ч гэр бүлийн дундын өмч байдаг. Гэрлэхээс өмнө авсан, өвөөр эсвэл бэлгээр ирсэн зүйл бол зөвхөн тэр хүний өөрийнх нь.";
const ownerQuestion = (k: K): DraftQuestion => {
  const [K_, G] = [up(k), k === "a" ? "Нэгдүгээр талын" : "Хоёрдугаар талын"];
  return voice(
    askChoice(`owner${K_}`, `${G} өгөх зүйл хэнийх вэ?`, `${G} зүйлийн эзэн`, [OWN, JOINT, FIRM, WARD, STATE], {
      help: OWNER_HELP,
      stop: [
        { is: WARD, message: "Хүүхдийн, асрамжид байгаа хүний эд хөрөнгийг зөвхөн түүний өөрийнх нь ашиг тусад зориулж шилжүүлж болно. Ийм хөрөнгийг энэ гэрээгээр солихгүй. Эхлээд сум, дүүргийн Засаг даргаас лавлаарай." },
        { is: STATE, message: "Төрийн болон орон нутгийн өмчийг энэ гэрээгээр солихгүй. Ийм хөрөнгийг эрх бүхий байгууллагын шийдвэрээр, тусгай хуулийн дагуу шилжүүлдэг. Тухайн хөрөнгийг хариуцаж байгаа байгууллагаас лавлаарай." },
      ],
    }),
    k,
    (w) => (w === "me" ? "Таны өгөх зүйл хэнийх вэ?" : "Нөгөө талын өгөх зүйл хэнийх вэ?"),
    (get) => `${OWNER_HELP}${adds(get, k) ? " Нэмж өгөх зүйл нь дундын бол мөн «дундын» гэж сонгоорой." : ""}`,
  );
};
const PRICE_HELP = {
  real: "Байр, байшин, газрын үнийг улсын бүртгэлд бодитоор нь мэдүүлдэг. Сүүлд бүртгэсэн үнээс бага үнэ бүртгэхгүй.",
  other: "Бодит үнийг нь бичээрэй. Үнийн зөрүү, алдангийг энэ үнээр тооцно.",
};
const valueQuestion = (k: K): DraftQuestion => {
  const [K_, G] = [up(k), k === "a" ? "Нэгдүгээр талын" : "Хоёрдугаар талын"];
  return voice(
    askMoney(`value${K_}`, `${G} өгөх зүйл хэдэн төгрөгийн үнэтэй вэ?`, `${G} зүйлийн үнэ`, { example: k === "a" ? "40 000 000" : "35 000 000", help: PRICE_HELP.other }),
    k,
    (w) => (w === "me" ? "Таны өгөх зүйл хэдэн төгрөгийн үнэтэй вэ?" : "Нөгөө талын өгөх зүйл хэдэн төгрөгийн үнэтэй вэ?"),
    (get) => `${realOf(get, k) ? PRICE_HELP.real : PRICE_HELP.other}${adds(get, k) ? " Нэмж өгөх зүйлийн үнийг энд оруулахгүй, дараа нь тусад нь асууна." : ""}`,
  );
};

/** Юуг юугаар солих, эзэн нь хэн бэ, солиход саадгүй юу */
const start: Part = {
  questions: [
    ...thingQuestions("a"),
    ...thingQuestions("b"),
    askChoice("also", "Аль нэг тал өөр зүйл нэмж өгөх үү?", "Нэмж өгөх тал", [ALSO_NO, ALSO_A, ALSO_B], { help: "Ж: үнийн зөрүүнд машин, мал өгөх, байртайгаа хамт тавилгаа өгөх. Зөрүүг мөнгөөр төлөх эсэхийг дараа нь асууна." }),
    askChoice("alsoKind", "Юу нэмж өгөх вэ?", "Нэмж өгөх зүйл", [CAR, HERD, THINGS], { showIf: [when("also", ALSO_A, ALSO_B)] }),
    ownerQuestion("a"),
    ownerQuestion("b"),
    askYesNo("kid", "Байр, газрын эздийн дунд 18 нас хүрээгүй хүүхэд бий юү?", "Хүүхэд өмчлөгч байгаа эсэх", { skip: (get) => !SIDES.some((k) => jointReal(get, k)), help: "Өмчлөх эрхийн гэрчилгээн дээр хүүхдийн нэр байвал «Тийм»." }),
    askChoice("rights", "Солилцох зүйлсийн аль нэгэнд өөр хүний эрх бий юү?", "Бусдын эрх", [FREE, RENTED, PLEDGED, DISPUTED], {
      help: "Ж: түрээслэгч сууж байгаа байр, банкны зээлийн барьцаанд байгаа машин, шүүх битүүмжилсэн хөрөнгө.",
      stop: [
        { is: PLEDGED, message: "Барьцаанд байгаа зүйлийг солиход барьцаа нь дагаж шилжих тул авсан хүн нь алдах эрсдэлтэй. Эхлээд зээлээ төлж, барьцаанаас чөлөөлүүлээд дараа нь энэ гэрээг бичүүлээрэй." },
        { is: DISPUTED, message: "Маргаантай, битүүмжлэгдсэн зүйлийг солиход авсан хүн нь алдах эрсдэлтэй. Эхлээд маргаанаа шийдэж, битүүмжлэлээ цуцлуулаарай." },
      ],
    }),
    askYesNo("citizen", "Газар, байшин авах тал Монгол Улсын иргэн, байгууллага мөн үү?", "Газар авах тал Монголынх эсэх", {
      skip: (get) => !anyKind(get, LAND, HOUSE),
      // Өмчилсөн газрыг зөвхөн иргэн, эзэмших эрхийг иргэн, байгууллага авна
      ask: (get) => {
        const own = SIDES.some((k) => isLanded(kindOf(get, k), plotOf(get, k)));
        const held = SIDES.some((k) => kindOf(get, k) === HOUSE && plotOf(get, k) === PLOT_HELD);
        if (!own) return { label: "Байшин, газар эзэмших эрх авах тал Монгол Улсын иргэн, байгууллага мөн үү?", help: "Газар эзэмших эрхийг зөвхөн Монгол Улсын иргэн, байгууллагад шилжүүлж болно." };
        return {
          label: held ? "Өмчилсөн газар авах тал Монгол Улсын иргэн, эзэмших эрхтэй газар авах тал Монголын иргэн, байгууллага мөн үү?" : "Өмчилсөн газар авах тал Монгол Улсын иргэн мөн үү?",
          help: "Өмчилсөн газрыг зөвхөн Монгол Улсын иргэн авч болно. Компани, байгууллага газар өмчилж чадахгүй.",
        };
      },
      stop: { is: "Үгүй", message: "Өмчилсөн газрыг гадаадын иргэн, байгууллагад шилжүүлэхийг хуулиар хориглодог. Газар эзэмших эрхийг ч зөвхөн Монголын иргэн, байгууллагад шилжүүлдэг." },
    }),
  ],
  check(a) {
    const get: Get = (id) => a[id];
    for (const k of SIDES) {
      if (!isLanded(kindOf(get, k), plotOf(get, k))) continue;
      if (a[`owner${up(k)}`] === FIRM)
        return {
          id: `owner${up(k)}`,
          message:
            kindOf(get, k) === LAND
              ? "Монгол Улсад газрыг зөвхөн иргэн өмчилдөг. Компани эзэмшдэг газрынхаа эрхийг шилжүүлэх бол эхний алхамд буцаж «Газар эзэмших эрх шилжүүлэх гэрээ»-г сонгоорой."
              : "Монгол Улсад газрыг зөвхөн иргэн өмчилдөг. Компанийн байшингийн газар бол «Эзэмших эрхтэй газар» гэж сонгоорой.",
        };
      if (a[`owner${up(flip(k))}`] === FIRM) return { id: `give${up(k)}`, message: "Өмчилсөн газрыг зөвхөн Монгол Улсын иргэн авч болно. Компани, байгууллагад шилжүүлэх боломжгүй." };
    }
    for (const k of SIDES)
      if (adds(get, k) && isListed(also(get)![1]) && also(get)![1] === kindOf(get, k))
        return { id: "alsoKind", message: `Нэг талын өгөх ${kindOf(get, k) === HERD ? "малыг" : "эд зүйлийг"} бүгдийг нь нэг жагсаалтад бичнэ. «Аль нэг тал өөр зүйл нэмж өгөх үү?» гэсэн асуултад «Үгүй» гэж хариулаад, нийт үнийг нь бичээрэй.` };
    if (a.kid === YES && SIDES.some((k) => jointReal(get, k) && !realOf(get, flip(k))))
      return { id: "kid", message: "Хүүхдийн хэсгийг эцэг, эх нь өөрийн хэрэгцээнд шилжүүлэхийг хуулиар хориглодог тул байр, газрыг нь машин, мал, эд зүйлээр энэ гэрээгээр солихгүй. Байр, газраар солих бол хүүхдийн хэсгийг шинээр авах байр, газарт бүртгүүлж болно. Өөр шийдэл хэрэгтэй бол сум, дүүргийн Засаг даргаас лавлаарай." };
    return null;
  },
  relies: ["126.2.4", "127.1.1", "274.1", "L17438692438732-34.3", "L17438692438732-59.2.4", "L492-5#4", "L118-28.4", "L346-28.1.1", "L346-27.1.3"],
};

const subject: Part = {
  questions: [
    valueQuestion("a"),
    valueQuestion("b"),
    askMoney("alsoValue", "Нэмж өгөх зүйл хэдэн төгрөгийн үнэтэй вэ?", "Нэмж өгөх зүйлийн үнэ", { example: "12 000 000", help: PRICE_HELP.other, showIf: [when("also", ALSO_A, ALSO_B)] }),
  ],
  fields(a): PrivateField[] {
    const get: Get = (id) => a[id];
    return SIDES.flatMap((k) => {
      const G = k === "a" ? "Нэгдүгээр талын" : "Хоёрдугаар талын";
      return [
        ...thingFields(kindOf(get, k), plotOf(get, k), k, `${G} зүйл`),
        ...(isListed(kindOf(get, k)) ? [{ key: `list${up(k)}`, label: `${G} өгөх ${kindOf(get, k) === HERD ? "мал" : "эд зүйл"}`, placeholder: kindOf(get, k) === HERD ? LIST_HINT.herd : LIST_HINT.things, multiline: true }] : []),
        ...(!adds(get, k)
          ? []
          : also(get)![1] === CAR
            ? thingFields(CAR, undefined, "also", `${G} нэмж өгөх машин`)
            : addsHerd(get, k)
              ? [{ key: "alsoHerd", label: `${G} нэмж өгөх мал`, placeholder: LIST_HINT.herd, multiline: true }]
              : [{ key: "alsoThings", label: `${G} нэмж өгөх эд зүйл`, placeholder: "Буйдан 1 иж бүрдэл, Samsung хөргөгч 1 ширхэг" }]),
        ...(a[`owner${up(k)}`] === FIRM ? [signerField(`signer${up(k)}`, G)] : []),
      ];
    });
  },
  clauses(c) {
    const out: ClauseSource[] = [
      { key: "swap", text: "Талууд доор заасан хөрөнгөө харилцан солилцож, тал бүр өөрийн хөрөнгийг нөгөө талын өмчлөлд шилжүүлнэ. Тал бүр өгч байгаа хөрөнгийн хувьд худалдагчийн, авч байгаа хөрөнгийн хувьд худалдан авагчийн эрх, үүрэгтэй байна.", law: ["274.1", "274.2"] },
    ];
    for (const k of SIDES) {
      const W = who(c, k);
      const herd = (what: string) => ({ text: `${W.G} ${what}: ${c.att(herdList(c.get, k), "d")} төрөл, нас, хүйс, им, тамгаар нь нэг бүрчлэн бичсэн мал.`, law: ["L313-9.2", "L313-9.3"] });
      if (kindOf(c.get, k) === HERD) out.push({ key: `thing${up(k)}`, ...herd("хөрөнгө") });
      else out.push({ key: `thing${up(k)}`, text: isListed(kindOf(c.get, k)) ? `${W.G} хөрөнгө: ${c.att(`list${up(k)}`, "d")} нэг бүрчлэн бичсэн эд зүйл.` : `${W.G} хөрөнгө: ${thingText(c, kindOf(c.get, k), plotOf(c.get, k), k)}` });
      if (addsHerd(c.get, k)) out.push({ key: `also${up(k)}`, ...herd("нэмж өгөх хөрөнгө") });
      else if (adds(c.get, k)) out.push({ key: `also${up(k)}`, text: `${W.G} нэмж өгөх хөрөнгө: ${also(c.get)![1] === CAR ? thingText(c, CAR, undefined, "also") : `${said(c, "alsoThings")}.`}` });
    }
    const [a, b] = SIDES.map((k) => c.get(`owner${up(k)}`));
    const sole = (W: string) => `${W} өгч байгаа хөрөнгийнхөө цорын ганц өмчлөгч бөгөөд тэр хөрөнгө нь гэр бүлийн болон бусад хүний дундын өмч биш гэдгийг мэдэгдэж байна.`;
    if (a === OWN && b === OWN) out.push({ key: "owner", text: sole("Тал бүр"), law: ["101.1", "127.2"] });
    else for (const k of SIDES) if (c.is(`owner${up(k)}`, OWN)) out.push({ key: `owner${up(k)}`, text: sole(who(c, k).N), law: ["101.1", "127.2"] });
    for (const k of SIDES) if (c.is(`owner${up(k)}`, FIRM)) out.push(signerClause(c, `signer${up(k)}`, who(c, k).G, who(c, flip(k)).d), { key: `owner${up(k)}`, text: `${who(c, k).N} өгч байгаа хөрөнгийнхөө өмчлөгч мөн бөгөөд түүнийг шилжүүлэх эрхтэй гэдгээ мэдэгдэж байна.`, law: ["101.1"] });
    const joint = SIDES.filter((k) => c.is(`owner${up(k)}`, JOINT));
    if (joint.length) {
      const real = joint.some((k) => realOf(c.get, k));
      out.push({
        key: "joint",
        text: `${joint.length === 2 ? "Хоёр талын" : who(c, joint[0]!).G} өгч байгаа хөрөнгө дундын өмч тул гэр бүлийн насанд хүрсэн гишүүн, хамтран өмчлөгч бүр зөвшөөрлөө ${c.att("consent", "d")} бичгээр өгнө.${real ? " Үл хөдлөх хөрөнгийн зөвшөөрлийг нотариатаар гэрчлүүлнэ." : ""}`,
        law: ["108.4", "128.1", ...(real ? ["128.2"] : [])],
      });
    }
    const kids = SIDES.filter((k) => jointReal(c.get, k));
    if (kidShare(c.get))
      out.push({
        key: "kidShare",
        text: `${kids.length === 1 ? `${who(c, kids[0]!).G} өгч байгаа үл хөдлөх хөрөнгийн хамтран өмчлөгчдийн дунд хүүхэд байгаа. ${who(c, kids[0]!).N}` : "Өгч байгаа үл хөдлөх хөрөнгийнх нь хамтран өмчлөгчдийн дунд хүүхэд байгаа тал"} хүүхдийн хэсгээс багагүй үнэтэй хэсгийг хариуд нь авах үл хөдлөх хөрөнгөд хүүхдийн нэр дээр бүртгүүлнэ. 14 нас хүрээгүй хүүхдийн өмнөөс хууль ёсны төлөөлөгч нь зөвшөөрлийн хуудсанд гарын үсэг зурна. 14–18 насны хүүхэд хууль ёсны төлөөлөгчийнхөө бичгээр өгсөн зөвшөөрлийн дагуу өөрөө гарын үсэг зурна.`,
        law: ["L17438692438732-34.2", "L17438692438732-34.3", "16.2", "17.2", "18.3"],
      });
    out.push({ key: "clean", text: `Тал бүр өгч байгаа хөрөнгө нь барьцаанд байхгүй, битүүмжлэгдээгүй, маргаангүй гэдгийг мэдэгдэж байна. ${c.is("rights", RENTED) ? "Доор заасан хөлслөгч, түрээслэгчээс өөр гуравдагч" : "Гуравдагч"} этгээд тэр хөрөнгөд эрхтэй болох нь тогтоогдвол түүнийг өгсөн тал нөгөө талдаа учирсан хохирлыг арилгана.`, law: ["243.1", "252.1", "261.1"] });
    if (c.is("rights", RENTED))
      out.push({ key: "rented", text: "Тал өгч байгаа хөрөнгөө бусдад хөлслүүлсэн, түрээслүүлсэн бол тэр гэрээ хүчинтэй үлдэж, түүнээс үүссэн эрх, үүрэг хөрөнгийн шинэ өмчлөгчид шилжинэ. Хөрөнгийг өгч байгаа тал уг гэрээг нөгөө талдаа өгнө. Хөлслөгч, түрээслэгчээс авсан барьцаа мөнгийг болон өмчлөх эрх шилжсэнээс хойших хугацааны төлбөрт урьдчилж авсан мөнгийг мөн нөгөө талдаа шилжүүлнэ.", law: ["297.1", ...(anyKind(c.get, FLAT, HOUSE) ? ["308.1"] : [])] });
    return out;
  },
  attachments(c) {
    const blank = Array.from({ length: 5 }, () => `${LINE}${LINE}`);
    const lists = listsOf(c.get).map(([k, key]) => {
      const [things, herd] = [kindOf(c.get, k) === THINGS, kindOf(c.get, k) === HERD || addsHerd(c.get, k)];
      return {
        key,
        title: `${who(c, k).G} өгөх ${herd ? (things ? "эд зүйл, малын" : "малын") : "эд зүйлийн"} жагсаалт`,
        paragraphs: [...(things ? [LIST_INTRO.things] : []), ...(herd ? [LIST_INTRO.herd] : [])],
        items: [...(isListed(kindOf(c.get, k)) ? rows(c, `list${up(k)}`, blank) : []), ...(addsHerd(c.get, k) ? rows(c, "alsoHerd", blank) : [])],
        sign: ["a", "b"],
      };
    });
    const joint = SIDES.filter((k) => c.is(`owner${up(k)}`, JOINT));
    if (!joint.length) return lists;
    const paper = consentPaper(
      "Дундын өмчийг солилцох зөвшөөрөл",
      [
        `Доор гарын үсэг зурсан хүн бүр ${joint.length === 2 ? "нэрийнх нь өмнө заасан талын" : who(c, joint[0]!).g} гэр бүлийн насанд хүрсэн гишүүн, эсхүл хөрөнгийн хамтран өмчлөгч бөгөөд энэ гэрээнд заасан тэр хөрөнгийг солилцохыг зөвшөөрч байна.`,
        ...(kidShare(c.get) ? ["Хүүхэд өмчлөгчийн өмнөөс гарын үсэг зурсан, эсхүл түүнд зөвшөөрөл өгсөн хууль ёсны төлөөлөгч нэрийнхээ ард хүүхдийн нэрийг бичнэ."] : []),
      ],
      false,
      joint.flatMap((k) => (joint.length === 2 ? ["1", "2"] : ["1", "2", "3"]).map((n) => `${who(c, k).G} хөрөнгийг солихыг зөвшөөрсөн хүн ${n}`)),
    );
    return [...lists, joint.some((k) => realOf(c.get, k)) ? { ...paper, paragraphs: [...paper.paragraphs, "Үл хөдлөх хөрөнгийн зөвшөөрлийг нотариатаар гэрчлүүлнэ."] } : paper];
  },
  explain(t) {
    const out = [`${tell(t, t.side).N} ${adds(t.get, t.side) ? "нийт " : ""}${mnt(worth(t.get, t.side))}, нөгөө тал ${adds(t.get, flip(t.side)) ? "нийт " : ""}${mnt(worth(t.get, flip(t.side)))} гэж үнэлсэн зүйлээ өгч, хоорондоо солилцоно.`];
    if (anyOwner(t.get, JOINT)) out.push("Дундын өмчийг солих тул гэр бүлийн насанд хүрсэн гишүүн, хамтын эзэн бүр зөвшөөрлийн хуудсанд гарын үсэг зурна.");
    if (kidShare(t.get)) out.push("Байр, газрын эздийн дунд хүүхэд байгаа тул түүний хэсгийг хариуд нь авах байр, газарт хүүхдийн нэр дээр бүртгүүлнэ.");
    if (anyKind(t.get, HERD)) out.push("Малыг төрөл, нас, хүйс, им, тамгаар нь нэг бүрчлэн жагсааж, гэрээнд хавсаргана. Малыг бусдад шилжүүлэхэд хуулиар ингэх ёстой.");
    if (t.is("rights", RENTED)) out.push("Түрээсийн гэрээ хэвээр үлдэж, тэр зүйлийг авсан тал шинэ түрээслүүлэгч нь болно.");
    return out;
  },
  warnings(t) {
    const [me, other] = [t.side, flip(t.side)];
    const out: Note[] = [];
    if (SIDES.some((k) => t.is(`owner${up(k)}`, JOINT) && realOf(t.get, k))) out.push({ text: "Байр, байшин, газар дундын өмч бол гэр бүлийн насанд хүрсэн гишүүдийн нотариатаар гэрчлүүлсэн зөвшөөрөл дутвал гэрээ хүчингүй болно.", law: "128.3" });
    if (ownerOf(t.get, me) === JOINT) out.push({ text: "Дундын өмчөө сольж байгаа тул хариуд нь авах зүйлийг хэний нэр дээр бүртгүүлэхээ бусад эзэнтэйгээ урьдчилж бичгээр тохироорой." });
    if (kidShare(t.get) && jointReal(t.get, me)) out.push({ text: "Хүүхдийн хэсгийг багасгасан, өөр зүйлд зарцуулсан бол эцэг, эх нь хүүхдэд учирсан хохирлыг төлнө. Хүүхэд 14 нас хүрснийхээ дараа өөрөө ч шүүхэд хандаж болно.", law: "L17438692438732-34.4" }, { text: "Хүүхдийн өмнөөс гарын үсэг зурах эцэг, эх нь дундын эзнийхээ хувьд бас зөвшөөрөл өгнө. Нэг хүн энэ хоёр үүргийг зэрэг гүйцэтгэж болох эсэхийг гэрээгээ гэрчлүүлэх нотариатчаас урьдчилж асуугаарай.", law: "L17438692438732-28.5" });
    out.push(
      realOf(t.get, other)
        ? { text: "Нөгөө тал үнэхээр эзэн нь мөн эсэх, барьцаа, битүүмжлэл байгаа эсэхийг улсын бүртгэлийн лавлагаагаар шалгаарай.", law: "91.2.1" }
        : { text: "Нөгөө тал үнэхээр эзэн нь мөн эсэхийг баримтаас нь шалгаарай. Хулгайлсан, гээгдсэн зүйл байвал жинхэнэ эзэн нь буцааж авах эрсдэлтэй.", law: "91.2.2" },
    );
    if (!t.is(`owner${up(me)}`, FIRM)) out.push({ text: "Танд өвөөр ирсэн зүйлийг солих гэж байгаа бол эхлээд өвлөх эрхийн гэрчилгээгээ аваарай. Түүнгүйгээр өвлөсөн зүйлээ шилжүүлэх эрхгүй.", law: "530.1" });
    if (t.is(`owner${up(me)}`, FIRM)) out.push(bigDeal(true), { text: "Нөгөө тал нь танай компанийн удирдлага, 20 хувь ба түүнээс дээш хувьцаатай эзэн, эсвэл тэдний гэр бүл, ойрын төрөл бол төлөөлөн удирдах зөвлөл, байхгүй бол хувьцаа эзэмшигчдийн хурал урьдчилж зөвшөөрнө. Ганц эзэн нь өөрөө удирддаг компанид энэ хамаарахгүй.", law: "L310-92.1" });
    if (t.is(`owner${up(other)}`, FIRM)) out.push(bigDeal(false));
    return out;
  },
  relies: ["108.1", "L17438692438732-34.5", "L310-89.1", "L310-89.2", "L310-89.3.1", "L13589-9.3"],
  before(c) {
    const out = listsOf(c.get).map(([, key]) => c.att(key, "acc"));
    if (c.yes("defects")) out.push(c.att("defects", "acc"));
    return [
      ...(out.length ? [`${out.join(", ")} бүрэн бөглөсөн эсэхээ шалгаарай. Бичээгүй зүйлийг дараа нь шаардахад хэцүү болж болзошгүй.`] : []),
      ...(anyKind(c.get, HERD) ? ["Мал, мах бэлтгэх гарал үүслийн гэрчилгээг сум, баг, дүүрэг, хорооны Засаг даргаас урьдчилж аваарай. Малын жагсаалтад төрөл, нас, хүйс, им, тамгыг нь бүрэн бичээрэй."] : []),
      ...(kidShare(c.get) ? ["Хүүхдийн төрсний гэрчилгээ, хууль ёсны төлөөлөгчийн иргэний үнэмлэхийг бэлдээрэй. Бүртгүүлэх мэдүүлэгт хүүхдийн нэр, хэсгийг заавал бичүүлээрэй."] : []),
      ...(anyOwner(c.get, JOINT) ? [`Дундын эзэн бүрээр ${c.att("consent", "d")} гарын үсэг зуруулаарай.${SIDES.some((k) => c.is(`owner${up(k)}`, JOINT) && realOf(c.get, k)) ? " Байр, газрын зөвшөөрлийг нотариатаар гэрчлүүлнэ." : ""}`] : []),
    ];
  },
};

const difference: Part = {
  questions: [
    askChoice("diff", "Үнийн зөрүүг мөнгөөр төлөх үү?", "Үнийн зөрүү", [PAY, EVEN], { skip: (get) => gap(get) === 0 }),
    askChoice("diffPay", "Зөрүүг хэзээ төлөх вэ?", "Зөрүү төлөх үе", [AT_SIGN, AT_SWAP, AFTER, PARTS], { showIf: [when("diff", PAY)] }),
    askCount("diffDays", "Хэд хоногийн дотор төлөх вэ?", "Зөрүү төлөх хоног", { unit: "хоног", min: 1, max: 90, example: "30", showIf: [when("diffPay", AFTER)] }),
    askCount("diffParts", "Хэдэн сар хувааж төлөх вэ?", "Хуваах тоо", { unit: "удаа", min: 2, max: 60, example: "6", help: "Сар бүр нэг удаа, тэнцүү хувааж төлнө.", showIf: [when("diffPay", PARTS)] }),
    askDate("diffFirst", "Эхний хуваарьт төлбөрийг хэзээ төлөх вэ?", "Эхний төлөлтийн өдөр", { showIf: [when("diffPay", PARTS)] }),
    askChoice("title", "Зөрүүг бүрэн төлж дуустал үнэтэй зүйлийн эзэн хэн байх вэ?", "Эзэн солигдох үе", [OWN_AFTER, OWN_NOW], {
      showIf: [when("diffPay", AFTER, PARTS)],
      skip: (get) => realOf(get, flip(payer(get))),
      help: "«Өгсөн тал эзэн хэвээр» гэвэл зөрүү бүрэн төлөгдөх хүртэл авсан хүн нь тэр зүйлийг бусдад зарж, барьцаалж болохгүй.",
    }),
  ],
  check(a) {
    const get: Get = (id) => a[id];
    if (pays(get) && a.diffPay === PARTS && Math.abs(gap(get)) < 1000 * Number(a.diffParts)) return { id: "diffParts", message: "Хуваах тоо хэт олон байна. Нэг удаагийн төлбөр 1 000 төгрөгөөс багагүй байх хэрэгтэй." };
    return null;
  },
  fields(a) {
    const get: Get = (id) => a[id];
    return pays(get) ? [{ key: "diffAccount", label: `${payer(get) === "a" ? "Хоёрдугаар" : "Нэгдүгээр"} талын данс (зөрүүг авах)`, placeholder: "Банк, дансны дугаар" }] : [];
  },
  clauses(c) {
    const more = also(c.get);
    const price = `Талууд ${c.A.g} хөрөнгийг ${mntWords(c.num("valueA"))}өөр, ${c.B.g} хөрөнгийг ${mntWords(c.num("valueB"))}өөр${more ? `, ${who(c, more[0]).g} нэмж өгөх ${ALSO_ACC[more[1]]} ${mntWords(c.num("alsoValue"))}өөр` : ""} үнэлсэн.`;
    const out: ClauseSource[] = [{ key: "value", text: `${price}${anyReal(c.get) ? " Үл хөдлөх хөрөнгийн үнийг улсын бүртгэлд энэ дүнгээр мэдүүлнэ." : ""}`, law: ["275.1", ...(anyReal(c.get) ? ["L13589-9.1.3", "L13589-9.2"] : [])] }];
    if (!pays(c.get)) {
      out.push({ key: "even", text: gap(c.get) === 0 ? "Солилцож байгаа хөрөнгийн үнэ тэнцүү тул талууд бие биедээ мөнгө нэмж төлөхгүй." : "Талууд үнийн зөрүүг мөнгөөр тооцохгүй, бие биедээ мөнгө нэмж төлөхгүй.", law: ["275.1"] });
      return out;
    }
    const [P, R, sum, n] = [who(c, payer(c.get)), who(c, flip(payer(c.get))), mntWords(Math.abs(gap(c.get))), c.num("diffParts")];
    const got = `${R.g} хөрөнгийг хүлээн`;
    out.push({ key: "diff", text: `${more ? `${R.G} өгөх хөрөнгийн нийт үнэ ${sum}өөр илүү` : `${R.G} хөрөнгө ${sum}өөр илүү үнэтэй`} тул ${P.N} энэ зөрүүг ${R.d} мөнгөөр төлнө.`, law: ["275.1"] });
    if (c.is("diffPay", AT_SIGN)) out.push({ key: "diffWhen", text: `${P.N} зөрүүг энэ гэрээнд гарын үсэг зурах өдөр бүрэн төлнө.`, law: ["208.1"] });
    if (c.is("diffPay", AT_SWAP)) out.push({ key: "diffWhen", text: `${P.N} зөрүүг ${got} авах өдөр бүрэн төлнө. Төлөх хүртэл ${R.N} хөрөнгөө өгөхгүй байж болно.`, law: ["208.1", "258.2"] });
    if (c.is("diffPay", AFTER)) out.push({ key: "diffWhen", text: `${P.N} зөрүүг ${got} авснаас хойш ${c.get("diffDays")} хоногийн дотор бүрэн төлнө.${realOf(c.get, flip(payer(c.get))) ? ` Энэ хугацаанд үл хөдлөх хөрөнгө ${P.abl} үл шалтгаалан түүний нэр дээр бүртгэгдээгүй бол зөрүүг бүртгэгдсэнээс хойш ажлын 3 өдрийн дотор төлнө.` : ""}`, law: ["262.1", "263.2.2", ...(realOf(c.get, flip(payer(c.get))) ? ["209.1"] : [])] });
    if (c.is("diffPay", PARTS)) out.push({ key: "diffWhen", text: `${P.N} зөрүүг сар бүр, нийт ${n} удаа хувааж төлнө. Эхний төлөлтийг ${dayMn(c.get("diffFirst"))} хийнэ. Төлөх өдөр, дүнг ${c.att("schedule", "d")} заасан хуваариар тогтооно.`, law: ["262.1", "263.2.2"] });
    if (later(c.get)) out.push({ key: "credit", text: `Зөрүүг нэг дор төлсөн ч дүн нь ижил байна. ${c.is("diffPay", AFTER) ? "Дараа" : "Хувааж"} төлсний төлөө хүү, нэмэлт төлбөр тооцохгүй. ${P.N} хугацаанаас нь өмнө төлж болно.`, law: ["263.2.1", "263.2.3", "208.5"] });
    out.push({ key: "diffAccount", text: `Мөнгийг ${R.g} дараах дансанд шилжүүлнэ: ${c.field("diffAccount")}. Бэлнээр төлсөн бол ${R.N} мөнгө авснаа бичгээр баталж өгнө.`, law: ["236.3"] });
    return out;
  },
  attachments(c) {
    if (!pays(c.get) || !c.is("diffPay", PARTS)) return [];
    const sum = Math.abs(gap(c.get));
    return [
      {
        key: "schedule",
        title: "Зөрүү төлөх хуваарь",
        paragraphs: [`Үнийн зөрүү нийт ${mnt(sum)}. ${who(c, payer(c.get)).N} дараах хуваариар төлнө.`],
        items: equalParts(sum, Math.max(1, c.num("diffParts")), c.get("diffFirst")).map((r) => `${r.date ? dayMn(r.date) : BLANK_DATE}: ${mnt(r.amount)}`),
        sign: ["a", "b"],
      },
    ];
  },
  explain(t) {
    if (!pays(t.get)) return [gap(t.get) === 0 ? "Хоёр зүйлийн үнэ тэнцүү тул хэн ч мөнгө нэмж төлөхгүй." : "Үнэ нь зөрүүтэй ч хэн ч мөнгө нэмж төлөхгүй."];
    const [P, sum] = [tell(t, payer(t.get)), Math.abs(gap(t.get))];
    if (t.is("diffPay", PARTS)) {
      const items = equalParts(sum, Math.max(1, t.num("diffParts")), t.get("diffFirst"));
      const [first, last] = [items[0]!, items.at(-1)!];
      return [`${P.N} зөрүү болох ${mnt(sum)}ийг сар бүр ${mnt(first.amount)}${last.amount === first.amount ? "" : `, хамгийн сүүлд ${mnt(last.amount)}`}, нийт ${items.length} удаа хувааж төлнө. Хүү нэмэхгүй.`];
    }
    const at = t.is("diffPay", AT_SIGN) ? "гэрээнд гарын үсэг зурах өдөр" : t.is("diffPay", AT_SWAP) ? "зүйлээ хүлээж авах өдөр" : `зүйлээ хүлээж авснаас хойш ${t.get("diffDays")} хоногийн дотор`;
    return [`${P.N} зөрүү болох ${mnt(sum)}ийг ${at} бүтнээр нь төлнө.${t.is("diffPay", AFTER) ? ` Хүү нэмэхгүй.${realOf(t.get, flip(payer(t.get))) ? ` Байр, газар тэр хүртэл ${t.me(payer(t.get)) ? "таны" : "түүний"} нэр дээр шилжээгүй бол шилжсэнээс хойш ажлын 3 өдрийн дотор төлнө.` : ""}` : ""}`];
  },
  warnings(t) {
    if (!pays(t.get)) return [];
    const [P, R] = [payer(t.get), flip(payer(t.get))];
    const out: Note[] = [];
    if (t.me(P)) out.push({ text: "Зөрүүг дансаар шилжүүлж, гүйлгээний утгад юуны төлбөр болохыг бичээрэй. Бэлнээр өгвөл хүлээн авсан баримтыг заавал аваарай.", law: "236.3" });
    if (t.me(P) && realOf(t.get, R) && !later(t.get)) out.push({ text: "Зөрүүг төлөх өдөр байр, газар хараахан таны нэр дээр бүртгэгдээгүй байна. Бүртгүүлсний дараа төлөх бол «Хүлээж авснаас хэд хоногийн дараа» гэдгийг сонгоорой.", law: "110.1" });
    if (t.me(R)) out.push({ text: "Зөрүүний мөнгө дансанд тань орсныг өөрөө шалгаарай. Гүйлгээний зураг мөнгө орсныг баталдаггүй." });
    if (t.me(R) && later(t.get))
      out.push(
        realOf(t.get, R)
          ? { text: "Байр, газраа өгөөд зөрүүг нь дараа авах гэж байна. Төлөгдөх хүртэл тэр байр, газрыг барьцаалах гэрээг тусад нь хийж, улсын бүртгэлд бүртгүүлбэл илүү найдвартай.", law: "166.1" }
          : { text: "Зөрүүг дараа авах тул нөгөө талын хаяг, ажлын газрыг сайн мэдэж аваарай. Төлөхгүй бол гэрээнээс татгалзаж, өгсөн зүйлээ буцааж авах эрхтэй.", law: "264.1" },
      );
    return out;
  },
};

const handover: Part = {
  questions: [
    askChoice("swap", "Зүйлээ хэзээ солилцох вэ?", "Солилцох үе", [TODAY, ONE_DAY, SPLIT], { help: "Нэг өдөр зэрэг солилцвол хоёр талд эрсдэл багатай." }),
    askDate("day", "Аль өдөр солилцох вэ?", "Солилцох өдөр", { showIf: [when("swap", ONE_DAY)] }),
    voice(askDate("dayA", "Нэгдүгээр тал зүйлээ аль өдөр өгөх вэ?", "Нэгдүгээр талын өгөх өдөр", { showIf: [when("swap", SPLIT)] }), "a", (w) => (w === "me" ? "Та зүйлээ аль өдөр өгөх вэ?" : "Нөгөө тал зүйлээ аль өдөр өгөх вэ?")),
    voice(askDate("dayB", "Хоёрдугаар тал зүйлээ аль өдөр өгөх вэ?", "Хоёрдугаар талын өгөх өдөр", { showIf: [when("swap", SPLIT)] }), "b", (w) => (w === "me" ? "Та зүйлээ аль өдөр өгөх вэ?" : "Нөгөө тал зүйлээ аль өдөр өгөх вэ?")),
  ],
  fields: (a) => (onlyReal((id) => a[id]) ? [] : [{ key: "place", label: "Зүйлээ хүлээлцэх газрын хаяг", placeholder: "Дүүрэг, хороо, байр, тоот" }]),
  clauses(c) {
    const out: ClauseSource[] = [];
    const [split, movable] = [c.is("swap", SPLIT), !onlyReal(c.get)];
    out.push(
      split
        ? { key: "handover", text: `${c.A.N} хөрөнгөө ${dayMn(c.get("dayA"))}, ${c.B.N} хөрөнгөө ${dayMn(c.get("dayB"))} хүлээлгэн өгнө. Эхэлж өгөх ёстой тал хөрөнгөө өгөөгүй бол нөгөө тал хөрөнгөө өгөхгүй байж болно.`, law: ["274.1", "209.1"] }
        : { key: "handover", text: `Талууд хөрөнгөө ${c.is("swap", TODAY) ? "энэ гэрээг байгуулсан өдөр" : dayMn(c.get("day"))} зэрэг солилцоно. Нэг тал хөрөнгөө өгөөгүй бол нөгөө тал хөрөнгөө өгөхгүй байж болно.`, law: ["274.1", "209.1"] },
      { key: "check", text: `Тал бүр хөрөнгийг хүлээн авахдаа байдлыг нь шалгана. Хүлээлгэн өгч байгаа тал холбогдох бичиг баримт, дагалдах хэрэгслийг хамт өгнө. Талууд ${c.att("act", "acc")} бөглөж, гарын үсэг зурна.`, law: ["243.1", "248.2"] },
    );
    if (anyReal(c.get)) out.push({ key: "vacate", text: `Үл хөдлөх хөрөнгөө өгч байгаа тал түүнийг чөлөөлж, энэ гэрээгээр өгөхөөс бусад эд зүйлээ гаргасан байдалтай хүлээлгэн өгнө.${c.is("rights", RENTED) ? " Хөлслөгч, түрээслэгчийн эзэмшиж байгаа хэсгийг чөлөөлөхгүй." : ""}` });
    if (movable) out.push({ key: "place", text: `Хөдлөх хөрөнгийг дараах хаягт хүлээлцэнэ: ${c.field("place").replace(/[.\s]+$/u, "")}. Тэндээс цааш тээвэрлэх зардлыг хүлээн авсан тал төлнө.`, law: ["245.1"] });
    if (anyReal(c.get) || !c.is("swap", TODAY)) out.push({ key: "keep", text: "Энэ гэрээг байгуулснаас хойш тал бүр нөгөө талдаа өгөх хөрөнгөө бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй." });
    if (anyReal(c.get))
      out.push(
        { key: "notary", text: `Талууд энэ гэрээг үл хөдлөх хөрөнгө байгаа нотариатын тойргийн нотариатчаар гэрчлүүлнэ.${bothReal(c.get) ? " Хоёр хөрөнгө өөр тойрогт байвал тойрог тус бүрийн нотариатчаар гэрчлүүлнэ." : ""} Гэрчлүүлээгүй бол гэрээ хүчин төгөлдөр болохгүй.`, law: ["109.2", "L400-7.3", "56.1.8"] },
        {
          key: "register",
          text: `Талууд ${c.is("swap", TODAY) ? "гэрээг гэрчлүүлснээс" : split ? "хоёр хөрөнгийг хүлээлгэн өгч дууссанаас" : "хөрөнгөө солилцсон өдрөөс"} хойш ажлын 5 өдрийн дотор үл хөдлөх хөрөнгийг өмчлөх эрхийг шинэ өмчлөгчийн нэр дээр шилжүүлэн бүртгүүлэх мэдүүлэг, шаардагдах баримтыг улсын бүртгэлийн байгууллагад өгнө.${bothReal(c.get) ? " Хоёр хөрөнгийн мэдүүлгийг зэрэг өгнө." : ""}`,
          law: ["109.1", "L13589-7.1"],
        },
        { key: "ownershipReal", text: "Улсын бүртгэлд бүртгүүлснээр үл хөдлөх хөрөнгийг өмчлөх эрх түүнийг авч байгаа талд шилжинэ.", law: ["110.1", "L13589-11.9"] },
      );
    if (bothReal(c.get)) out.push({ key: "keepBoth", text: "Хоёр талын үл хөдлөх хөрөнгө хоёулаа шинэ өмчлөгчийн нэр дээр бүртгэгдэх хүртэл тал бүр хүлээн авсан хөрөнгөө бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй." });
    out.push(...movables(c));
    out.push({ key: "risk", text: "Хөрөнгө тохиолдлоор устах, гэмтэх эрсдэлийг хүлээлгэн өгөх хүртэл түүнийг өгч байгаа тал, түүнээс хойш хүлээн авсан тал хариуцна.", law: ["247.1"] });
    if (SIDES.some((k) => kindOf(c.get, k) === HOUSE && plotOf(c.get, k) === PLOT_HELD))
      out.push({ key: "plotHeld", text: "Байшингийн газрыг эзэмших эрхийг талууд тусдаа гэрээгээр шилжүүлнэ. Тэр гэрээг нотариатаар гэрчлүүлж, эрхийн гэрчилгээ шилжүүлэх хүсэлтээ аймаг, сумын Засаг дарга, эсхүл нийслэл, дүүргийн газрын албанд гаргана.", law: ["L216-38.1", "L216-38.2.1", "L216-38.3"] });
    if (anyReal(c.get) || anyKind(c.get, CAR)) out.push({ key: "insurance", text: "Хөрөнгө даатгалтай бол талууд өмчлөх эрх шилжсэнийг даатгагчид нэн даруй мэдэгдэнэ.", law: ["443.9"] });
    return out;
  },
  attachments(c) {
    const items = SIDES.flatMap((k) => {
      const G = `${who(c, k).G} хөрөнгө`;
      const plus = !adds(c.get, k) ? [] : (also(c.get)![1] === THINGS ? [`Бүрэн эсэх, илэрсэн гэмтэл: ${LINE}`] : handLines(also(c.get)![1])).map((x) => `${who(c, k).G} нэмж өгсөн ${ALSO_WORD[also(c.get)![1]]}. ${x}`);
      return [...(c.is("swap", SPLIT) ? [`${G} хүлээлцсэн өдөр: ${LINE}`] : []), ...handLines(kindOf(c.get, k)).map((x) => `${G}. ${x}`), ...plus];
    });
    if (!c.is("swap", SPLIT)) items.unshift(`Хүлээлцсэн өдөр: ${LINE}`);
    const days = ["эхний", "дараагийн"].flatMap((d) => [FIRST, SECOND].map((x) => `${x}, ${d} хүлээлцэх өдөр`));
    return [{ key: "act", title: "Солилцсон хөрөнгө хүлээлцсэн акт", paragraphs: [c.is("swap", SPLIT) ? "Хөрөнгө хүлээлцэх өдөр бүрд тухайн хөрөнгийн мөрийг бөглөж, гарын үсэг зурна." : "Энэ хуудсыг хөрөнгөө солилцох өдөр бөглөнө."], items, sign: c.is("swap", SPLIT) ? days : ["a", "b"] }];
  },
  explain(t) {
    const on = (k: K) => (t.get(`day${up(k)}`) ? dayMn(t.get(`day${up(k)}`)) : "гэрээнд гараар бичсэн өдөр");
    const out = [
      t.is("swap", SPLIT)
        ? t.get("dayA") || t.get("dayB")
          ? `Та зүйлээ ${on(t.side)}, нөгөө тал ${on(flip(t.side))} өгнө.`
          : "Та болон нөгөө тал зүйлээ өгөх өдрөө гэрээнд гараар бичнэ. Тал бүр тэнд бичсэн өдрөө зүйлээ өгнө."
        : `Зүйлээ ${t.is("swap", TODAY) ? "гэрээ хийсэн өдрөө" : t.get("day") ? dayMn(t.get("day")) : "гэрээнд гараар бичсэн өдөр"} зэрэг солилцоно.`,
    ];
    if (anyReal(t.get)) out.push("Гэрээг нотариатаар заавал гэрчлүүлнэ. Нотариатч бүр тодорхой нутаг хариуцдаг бөгөөд түүнийг «нотариатын тойрог» гэдэг. Байр, газар тань аль тойрогт байна, тэндхийн нотариатчид очно. Байр, байшин, газар улсын бүртгэлд бүртгүүлсэн өдрөөс шинэ эзэнтэй болно.");
    if (keepsTitle(t.get)) {
      const mine = t.me(flip(payer(t.get)));
      if (!anyReal(t.get))
        out.push(
          t.is("swap", SPLIT)
            ? `Хоёулаа зүйлээ өгч дууссан үед ${mine ? "нөгөө талын өгсөн зүйл таных" : "таны өгсөн зүйл нөгөө талынх"} болно.`
            : `${mine ? "Нөгөө талын өгсөн зүйлийг хүлээж авснаар та" : "Таны өгсөн зүйлийг хүлээж авснаар нөгөө тал"} эзэн нь болно. Ердийн үед ийм гэрээг нотариатаар гэрчлүүлэх нь заавал биш.`,
        );
      const wait = anyReal(t.get) ? "төлж, байр, газрыг шинэ эзнийх нь нэр дээр бүртгүүлэх хүртэл" : t.is("swap", SPLIT) ? "төлж, хоёулаа зүйлээ өгч дуустал" : "төлж дуустал";
      out.push(`Зөрүүг бүрэн ${wait} ${mine ? "таны өгсөн зүйл таны" : "нөгөө талын өгсөн зүйл түүний"} өмч хэвээр байна.`);
    } else if (!onlyReal(t.get))
      out.push(
        anyReal(t.get)
          ? "Машин, мал, эд зүйл нь байр, газрыг шинэ эзнийх нь нэр дээр бүртгүүлэх хүртэл хуучин эзнийхээ өмч хэвээр байна."
          : t.is("swap", SPLIT)
            ? "Хоёулаа зүйлээ өгч дууссан үед тэдгээр нь шинэ эзэнтэй болно."
            : "Зүйлээ хүлээж авснаар шинэ эзэнтэй болно. Ердийн үед ийм гэрээг нотариатаар гэрчлүүлэх нь заавал биш.",
      );
    return out;
  },
  warnings(t) {
    const other = flip(t.side);
    const out: Note[] = [];
    if (realOf(t.get, other)) out.push({ text: "Улсын бүртгэлд таны нэр дээр бүртгэгдтэл та эзэн болохгүй. Мэдүүлгээ бүү хойшлуулаарай.", law: "110.1" });
    if (bothReal(t.get)) out.push({ text: "Хоёр байр, газрын мэдүүлгийг нэг өдөр өгөөрэй. Зөвхөн таных нөгөө талын нэр дээр шилжвэл та аль алиных нь эзэн биш болж болзошгүй.", law: "110.1" });
    if (realOf(t.get, other) && !t.is("swap", TODAY)) out.push({ text: "Байр, газар дараа шилжих тул улсын бүртгэлд урьдчилсан тэмдэглэл хийлгээрэй. Ингэвэл дараа нь өөр хүний нэр дээр хийсэн бүртгэл таны эрхийг хохироохгүй.", law: "185.3" });
    if (t.is("swap", SPLIT)) out.push({ text: "Эхэлж өгсөн тал эрсдэлтэй. Боломжтой бол зүйлээ нэг өдөр, зэрэг солилцоорой." });
    if (!anyReal(t.get) && SIDES.every((k) => isListed(kindOf(t.get, k)))) out.push({ text: "Аль нэг тал өөрт байгаа бүх хөрөнгөө, эсвэл бүх хөрөнгийнхөө тодорхой хэсгийг (жишээ нь, талыг нь) нэг дор өгч байгаа бол гэрээг заавал нотариатаар гэрчлүүлнэ.", law: "190.2" });
    return out;
  },
  before: (c) => [
    ...(anyReal(c.get) ? [NOTARY_STEP] : []),
    c.is("swap", TODAY) ? `${c.att("act", "acc")} зүйлээ солилцохдоо бөглөж, гарын үсэг зураарай.` : `${c.att("act", "acc")} одоо бөглөхгүй. Хадгалаад, зүйлээ солилцох өдөр бөглөж, гарын үсэг зураарай.`,
  ],
};

/** Хөдлөх зүйлийг өмчлөх эрх хэзээ шилжих: нөгөө талын гүйцэтгэлээс түрүүлж шилжихгүй байх нь хоёр талд шударга (111.1, 112.1) */
function movables(c: Ctx): ClauseSource[] {
  if (onlyReal(c.get)) return [];
  const out: ClauseSource[] = [];
  const R = flip(payer(c.get));
  const held = keepsTitle(c.get);
  const no = "бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй";
  const paid = anyReal(c.get) ? "төлж, үл хөдлөх хөрөнгийг шинэ өмчлөгчийн нэр дээр бүртгүүлснээр" : c.is("swap", SPLIT) ? "төлж, хоёр тал хөрөнгөө хүлээлгэн өгч дууссанаар" : "төлснөөр";
  if (held) out.push({ key: "title", text: `${who(c, R).G} өгсөн хөрөнгийг өмчлөх эрх нь зөрүүг бүрэн ${paid} ${who(c, flip(R)).d} шилжинэ. Түүнээс өмнө ${who(c, flip(R)).N} уг хөрөнгийг ${no}.`, law: [...(paid === "төлснөөр" ? [] : ["111.1"]), "112.1"] });
  // Зөрүүгээ төлтөл барих зүйлээс өөр хөдлөх зүйл
  const rest = SIDES.filter((k) => (!realOf(c.get, k) || adds(c.get, k)) && !(held && k === R));
  if (!rest.length) return out;
  const what = held ? `${who(c, rest[0]!).G} өгсөн хөдлөх хөрөнгийг` : "Хөдлөх хөрөнгийг";
  if (anyReal(c.get)) out.push({ key: "ownership", text: `${what} өмчлөх эрх нь ${bothReal(c.get) ? "хоёр талын үл хөдлөх хөрөнгийг хоёуланг нь" : "үл хөдлөх хөрөнгийг"} шинэ өмчлөгчийн нэр дээр бүртгүүлснээр хүлээн авсан талд шилжинэ. Хүлээн авсан тал түүнээс өмнө уг хөрөнгийг ${no}.`, law: ["111.1"] });
  else if (c.is("swap", SPLIT)) out.push({ key: "ownership", text: `${what} өмчлөх эрх нь хоёр тал хөрөнгөө хүлээлгэн өгч дууссанаар хүлээн авсан талд шилжинэ. Хүлээн авсан тал түүнээс өмнө уг хөрөнгийг ${no}.`, law: ["111.1"] });
  else out.push({ key: "ownership", text: `${what} хүлээн авснаар түүнийг өмчлөх эрх хүлээн авсан талд шилжинэ.`, law: ["111.1"] });
  return out;
}

/** Машин, малын тусгай журам; байр, газрын төлбөр, татвар */
const special: Part = {
  questions: [askChoice("plate", "Машины улсын дугаарыг яах вэ?", "Машины дугаар", [PLATE_WITH, PLATE_KEEP], { skip: (get) => !anyKind(get, CAR) })],
  clauses(c) {
    const out: ClauseSource[] = [];
    if (anyKind(c.get, CAR))
      out.push(
        { key: "carRegister", text: "Талууд өмчлөх эрх шилжсэнээс хойш 72 цагийн дотор машиныг шинэ өмчлөгчийн нэр дээр шилжүүлэн бүртгүүлнэ. Машинаа өгсөн тал шилжүүлэх хүсэлтийг цахимаар гаргана, эсхүл өөрөө буюу түүний итгэмжлэгдсэн төлөөлөгч бүртгэлийн газарт очиж, шаардагдах баримтыг өгнө.", law: ["L29-17¹.1"] },
        { key: "plate", text: c.is("plate", PLATE_KEEP) ? "Машинаа өгсөн тал улсын дугаараа өөртөө авч үлдэнэ. Машин авсан тал машинд шинэ дугаар авна." : "Улсын дугаар машинтай хамт шилжинэ. Бүртгэлийн журмаар дугаарыг солих шаардлагатай бол машин авсан тал шинэ дугаар авна." },
        { key: "carTaxes", text: "Машин хүлээлгэн өгөхөөс өмнөх хугацааны татвар, торгууль, зам ашигласны төлбөрийг машинаа өгсөн тал, түүнээс хойшхийг машин авсан тал төлнө. Нэр шилжүүлэхэд саад болох өр, торгуулийг тухайн хугацааг хариуцсан тал нэр шилжүүлэхээс өмнө төлж дуусгана." },
      );
    if (anyKind(c.get, HERD))
      out.push(
        { key: "health", text: "Мал өгч байгаа тал малаа ялган тэмдэглэж, бүртгэсэн бөгөөд малд халдварт өвчний шинж тэмдэг илрээгүй гэдгийг мэдэгдэж байна.", law: ["L13026-7.4.1", "L13026-7.5.3"] },
        { key: "origin", text: "Мал өгч байгаа тал мал, мах бэлтгэх гарал үүслийн гэрчилгээг харьяа сум, баг, дүүрэг, хорооны Засаг даргаас авч, малтай хамт өгнө.", law: ["L313-7.1.4", "L313-10.1"] },
        { key: "vet", text: "Малыг өөр сум, дүүргийн нутаг дэвсгэрт гаргах бол мал өгч байгаа тал мал эмнэлгийн гэрчилгээг өөрийн зардлаар урьдчилан авч, малтай хамт өгнө. Мал авсан тал малыг өөр сум, дүүргээс авчрахаа мал эмнэлгийн тасагт урьдчилан мэдэгдэж, авчирсан даруй үзлэг хийлгэн, тухайн сум, дүүрэгт бүртгүүлнэ.", law: ["L13026-7.4.2", "L13026-7.4.3"] },
      );
    if (anyReal(c.get))
      out.push(
        { key: "bills", text: `Үл хөдлөх хөрөнгөө өгсөн тал түүнийг хүлээлгэн өгөх хүртэлх хугацааны ${anyKind(c.get, FLAT, HOUSE) ? "цахилгаан, дулаан, ус, ашиглалтын төлбөр, " : ""}үл хөдлөх эд хөрөнгийн албан татварыг төлж дуусгана. Түүнээс хойшхийг хүлээн авсан тал төлнө.` },
        ...(anyKind(c.get, FLAT, HOUSE) ? [{ key: "address", text: "Байр, байшингаа өгсөн тал тэнд бүртгэлтэй өөрийн болон гэр бүлийнхээ гишүүдийн оршин суугаа газрын хаягийг хүлээлгэн өгснөөс хойш 10 хоногийн дотор шилжүүлэн бүртгүүлнэ.", law: ["L13540-19.1"] }] : []),
        { key: "taxOffice", text: "Талууд өмчлөх эрх шилжсэнээс хойш 7 хоногийн дотор үл хөдлөх хөрөнгө шилжүүлсэн, шилжүүлж авсан тухай баримтаа тус тусын харьяалагдах татварын албанд гаргаж өгнө.", law: ["L14403-26.4", "L14403-28.4"] },
        { key: "incomeTax", text: "Хөрөнгөө шилжүүлснээс олсон орлогод татвар ногдвол тал бүр өөрт ногдсон татварыг өөрөө төлнө.", law: ["L14403-28.1"] },
      );
    return out;
  },
  explain: (t) => (anyKind(t.get, CAR) ? ["Машиныг эзэн нь солигдсоноос хойш 72 цагийн дотор шинэ эзнийх нь нэр дээр шилжүүлнэ. Өмнөх татвар, торгуулийг нь хуучин эзэн төлнө."] : []),
  warnings(t) {
    const [me, other] = [t.side, flip(t.side)];
    const out: Note[] = [];
    if (gives(t.get, other, CAR))
      out.push(
        { text: "Авах машиныхаа арлын дугаар, гэрчилгээ, төлөөгүй татвар, торгууль, барьцааг нэр шилжүүлэхээс өмнө шалгаарай." },
        t.is("plate", PLATE_KEEP)
          ? { text: "Нөгөө тал дугаараа авч үлдэх тул машинд шинэ дугаар авна. Нийслэлд дугаарыг тогтоосон тоонд багтаан олгодог тул дугаар авч чадах эсэхээ урьдчилж тодруулаарай.", law: "L29-17¹.5" }
          : { text: "Нийслэлийн бүртгэлтэй машины эзэн нийслэлийн оршин суугч байх ёстой. Орон нутагт оршин суудаг бол машиныг хаана бүртгүүлэхээ урьдчилж тодруулаарай.", law: "L29-17¹.8" },
      );
    if (gives(t.get, me, CAR)) {
      out.push({ text: "Машинаа өгсөн ч нэрээ шилжүүлээгүй бол торгууль, татвар таны нэр дээр бичигдсээр байх эрсдэлтэй. Нэрийг нь хамт очиж шилжүүлээрэй." });
      if (t.is("plate", PLATE_KEEP)) out.push({ text: "Дугаараа үлдээх хүсэлтийг машины нэр шилжүүлэхээс өмнө автотээврийн бүртгэлийн газарт гаргаарай." });
    }
    if (anyKind(t.get, HERD)) out.push({ text: "Мал хүлээлцэхээс өмнө гарал үүслийн гэрчилгээ, нэг бүрчилсэн жагсаалт бэлэн эсэхийг шалгаарай. Малыг бусдын өмчлөлд шилжүүлэхэд хоёулаа хуулиар шаардлагатай.", law: "L313-7.1.4" }, { text: "Мал эмнэлгийн гэрчилгээгүй малыг өөр сум, дүүрэгт тээвэрлэвэл хяналтын цэгт саатуулж, 14 хоногоос доошгүй хугацаанд хорио цээрийн хяналтад авна.", law: "L13026-7.6" });
    if (realOf(t.get, me)) out.push({ text: `Улсын бүртгэлд нэр шилжсэнээс хойш 7 хоногийн дотор байр, газраа ${realOf(t.get, other) ? "өгснөө, шинээр авснаа хоёуланг нь" : "өгснөө"} татварын албанд мэдэгдээрэй. Мэдэгдэхгүй бол торгууль ногдоно.`, law: "L12695-11.19#3.1" });
    else if (realOf(t.get, other)) out.push({ text: "Улсын бүртгэлд нэр шилжсэнээс хойш 7 хоногийн дотор байр, газрын эзэн болсноо татварын албанд мэдэгдэж, бүртгүүлээрэй. Мэдэгдэхгүй бол торгууль ногдоно.", law: "L12695-11.19#2.4" });
    if (realOf(t.get, me) && ownerOf(t.get, me) !== FIRM) out.push({ text: "Мөнгө аваагүй ч байр, газраа сольсныг борлуулсантай адилтгаж, орлогын албан татвар ногдуулж болзошгүй. Энэ татварыг зардал хасахгүй, нийт үнээс нь тооцдог тул хэдийг төлөхөө татварын албанаас урьдчилж лавлаарай.", law: "L14410-17.1.1" });
    if (trades(t.get, me)) out.push({ text: "Нэмэгдсэн өртгийн албан татвар төлдөг бизнес бараагаа сольсон бол борлуулсны адил энэ татварыг тооцно. Татварын алба барааг зах зээлийн үнээр нь үнэлдэг.", law: "L11227-9.2.2" });
    if (anyKind(t.get, THINGS)) out.push({ text: "Галт зэвсгийг зөвхөн хуулийн шаардлага хангасан хүнд шилжүүлж, цагдаагийн байгууллагад мэдэгдэж, бүртгэлийг нь өөрчилдөг. Ийм зүйл байвал эхлээд цагдаагийн байгууллагаас лавлаарай.", law: "L11270-18.1" });
    return out;
  },
  before: (c) => (anyReal(c.get) || anyKind(c.get, CAR) || SIDES.some((k) => trades(c.get, k)) ? ["Солилцооноос олсон орлогод татвар ногдох эсэх, хэзээ мэдүүлэхийг харьяа татварын албанаас урьдчилж лавлаарай."] : []),
  relies: ["L12695-11.19#2.4", "L14410-10.1.1", "L11227-4.1.1"],
};

const bad = (get: Get) => (anyKind(get, HERD) ? ["гэмтэл, дутагдал, өвчин", "гэмтэл, дутагдал, өвчнийг"] : ["гэмтэл, дутагдал", "гэмтэл, дутагдлыг"]);
const quality: Part = {
  questions: [
    {
      ...askYesNo("defects", "Мэдэж байгаа гэмтэл, дутагдал бий юү?", "Мэдэгдэж байгаа гэмтэл"),
      ask: (get) => ({ label: `Мэдэж байгаа ${bad(get)[0]} бий юү?`, help: "Хоёр талын зүйлийн аль нэгэнд нь байвал «Тийм». Гэрээний хавсралтад тал бүр өөрийнхөө зүйлийнхийг жагсааж бичнэ." }),
    },
    askChoice("shop", "Аль нэг тал нь ийм зүйлийг бизнесээрээ зардаг уу?", "Бизнес эрхэлдэг тал", [SHOP_NONE, SHOP_A, SHOP_B, SHOP_BOTH], { skip: (get) => !anyKind(get, CAR, THINGS) && !anyOwner(get, FIRM), help: "Ж: машин зардаг хүн, дэлгүүр, байр барьж зардаг компани." }),
    askChoice("after", "Солилцсоны дараа гэмтэл, доголдол илэрвэл яах вэ?", "Дараа илэрсэн доголдол", [WARRANTY, AS_IS, BY_LAW], { help: "Хуулиараа бол эзэн солигдсоноос хойш 6 сарын дотор илэрсэн доголдлоор шаардлага гаргаж болно." }),
    askCount("warrantyDays", "Баталгаа хэд хоног үргэлжлэх вэ?", "Баталгаат хоног", { unit: "хоног", min: 1, max: 1095, example: "30", showIf: [when("after", WARRANTY)] }),
  ],
  check: (a) => (a.after === AS_IS && shopSells((id) => a[id]) ? { id: "after", message: "Нэг тал нь ийм зүйл зардаг бизнестэй бол «дараа нь хариуцахгүй» гэсэн нөхцөл нь нөгөө талын хэрэглэгчийн эрхийг бууруулах тул хүчингүй. «Тал бүр өгсөн зүйлдээ баталгаа өгнө», эсвэл «Тусгайлан тохирохгүй, хуулиараа» гэдгийг сонгоорой." } : null),
  fields: (a) =>
    a.defects === YES
      ? [
          { key: "defectsA", label: "Нэгдүгээр талын зүйлийн мэдэж байгаа гэмтэл", placeholder: "Мөр бүрд нэгийг бичнэ. Ж: Урд гупер цуурсан", multiline: true },
          { key: "defectsB", label: "Хоёрдугаар талын зүйлийн мэдэж байгаа гэмтэл", placeholder: "Мөр бүрд нэгийг бичнэ. Ж: Угаалгын өрөөний таазанд ус гоожсон", multiline: true },
        ]
      : [],
  clauses(c) {
    const known = c.yes("defects") ? ` ${c.att("defects", "d")} бичсэн зүйлээр ийм шаардлага гаргахгүй.` : "";
    const hidden: ClauseSource = { key: "hidden", text: "Тал бүр өөрийн мэдсээр байж нуусан доголдлыг хариуцна.", law: ["255.2"] };
    return [
      { key: "honest", text: "Тал бүр өгч байгаа хөрөнгийнхөө байдал, засварласан түүх, ашиглах, хадгалах нөхцөлийн талаар мэддэг бүхнээ нөгөө талдаа үнэн зөв хэлсэн байна.", law: ["243.2"] },
      c.yes("defects")
        ? { key: "known", text: `Талуудын мэдэж байгаа ${bad(c.get)[1]} ${c.att("defects", "d")} бичсэн. Тал бүр нөгөө талынхаа бичсэнтэй танилцсан.`, law: ["255.1.1"] }
        : { key: "known", text: `Тал бүр өгч байгаа хөрөнгөдөө өөрийнх нь мэдэж байгаа ${bad(c.get)[0]} байхгүй гэдгийг мэдэгдэж байна.`, law: ["243.2"] },
      {
        key: "found",
        text: `Хүлээлцэх үед энэ гэрээнд бичээгүй доголдол илэрвэл хүлээн авах тал тэр хөрөнгийг хүлээн авахгүй байж болно.${c.is("after", AS_IS) ? "" : ` Тэр доголдлыг ${c.att("act", "d")} бичиж, хөрөнгийг хүлээн авсан бол хөрөнгийг өгсөн тал доголдлыг хүлээлцсэн өдрөөс хойш 30 хоногийн дотор өөрийн зардлаар арилгана. Энэ хугацаанд арилгаагүй бол хүлээн авсан тал арилгах зардлаа төлүүлэх, эсхүл гэрээг цуцлах эрхтэй.`}`,
        law: ["213.2", ...(c.is("after", AS_IS) ? [] : ["253.1", "253.2", "254.1"])],
      },
      ...(c.is("after", WARRANTY)
        ? [
            { key: "warranty", text: `Тал бүр өгсөн хөрөнгөдөө хүлээлгэн өгсөн өдрөөс хойш ${c.get("warrantyDays")} хоногийн баталгаа өгнө. Энэ хугацаанд доголдол илэрвэл хөрөнгийг өгсөн тал түүнийг өөрийн зардлаар арилгана. Арилгаагүй бол хүлээн авсан тал арилгах зардлаа төлүүлэх, эсхүл гэрээг цуцлах эрхтэй.${known}`, law: ["253.1", "253.2", "254.1", "254.6"] },
            { key: "notCovered", text: "Ердийн элэгдэл болон хүлээн авсан тал тээвэрлэх, хадгалах, ашиглах, арчлах журмыг зөрчсөнөөс үүссэн доголдолд баталгаа хамаарахгүй.", law: ["255.1.3"] },
            hidden,
          ]
        : c.is("after", AS_IS)
          ? [
              { key: "asIs", text: "Талууд хөрөнгийг үзэж шалгасан бөгөөд одоо байгаа байдлаар нь солилцож байна. Хүлээн авснаас хойш илэрсэн доголдлыг хөрөнгийг өгсөн тал хариуцахгүй. Харин өмчлөх эрх, барьцаа, гуравдагч этгээдийн эрхтэй холбоотой хариуцлагаас аль ч тал чөлөөлөгдөхгүй.", law: ["252.1", "257.1"] },
              { key: "hidden", text: "Дээрх заалт мэдсээр байж нуусан доголдолд хамаарахгүй. Тийм доголдлыг нуусан тал хариуцна.", law: ["257.1"] },
            ]
          : [{ key: "byLaw", text: `Өмчлөх эрх шилжсэнээс хойш зургаан сарын дотор, хүлээн авах үед байсан доголдол илэрвэл хөрөнгийг хүлээн авсан тал түүнийг арилгуулах, ижил төрлийн доголдолгүй зүйлээр солиулах, гаргасан зардлаа төлүүлэх, эсхүл гэрээг цуцлахыг шаардах эрхтэй.${known}`, law: ["254.1", "254.6"] }, hidden]),
      ...(shopSells(c.get)
        ? [
            {
              key: "consumer",
              text: `${(c.is("shop", SHOP_A) ? c.B : c.A).N} хөрөнгийг хувийн, гэр бүлийн хэрэгцээндээ авсан бол хэрэглэгчийн эрхийг хамгаалах хуульд заасан эрхээ бүрэн эдэлнэ.${shortWarranty(c.get) ? " Баталгаат хугацаа дууссан ч өмчлөх эрх шилжсэнээс хойш зургаан сарын дотор, хүлээн авах үед байсан доголдол илэрвэл түүнийг арилгуулах, ижил төрлийн доголдолгүй зүйлээр солиулах, гаргасан зардлаа төлүүлэх, эсхүл гэрээг цуцлахыг шаардах эрхтэй." : ""} ${(c.is("shop", SHOP_A) ? c.B : c.A).N} доголдлыг арилгуулахын оронд тухайн хөрөнгийн энэ гэрээнд заасан үнийг доголдлын хэмжээнд тохируулан бууруулж, бууруулсан дүнг мөнгөөр төлүүлэхийг мөн шаардаж болно. ${(c.is("shop", SHOP_A) ? c.A : c.B).N} доголдлыг арилгах шаардлагыг авснаас хойш 30 хоногийн дотор биелүүлнэ. Энэ хугацааг хүндэтгэн үзэх шалтгаангүйгээр хэтрүүлбэл хэтэрсэн хоног тутамд тухайн хөрөнгийн энэ гэрээнд заасан үнийн 0,1 хувьтай тэнцэх алданги төлнө.`,
              law: [...(shortWarranty(c.get) ? ["254.1", "HEHT-5.3"] : []), "HEHT-6.3.2", "HEHT-10.4", "HEHT-11.2", "HEHT-15.2"],
            },
          ]
        : []),
    ];
  },
  attachments(c) {
    if (!c.yes("defects")) return [];
    const lines = SIDES.flatMap((k) => rows(c, `defects${up(k)}`, Array.from({ length: 3 }, () => `${LINE}${LINE}`)).map((x) => `${who(c, k).G} хөрөнгө: ${x}`));
    return [{ key: "defects", title: "Солилцох хөрөнгийн мэдэгдэж байгаа гэмтэл, дутагдал", paragraphs: ["Тал бүр мэдэж байгаа бүхнээ энд бичиж, нөгөө талдаа танилцуулсан."], items: lines, sign: ["a", "b"] }];
  },
  explain(t) {
    const biz = tell(t, t.is("shop", SHOP_A) ? "a" : "b");
    const buyer = tell(t, t.is("shop", SHOP_A) ? "b" : "a");
    return [
      t.is("after", WARRANTY)
        ? `Баталгаа ${t.get("warrantyDays")} хоног. Энэ хугацаанд доголдол илэрвэл тэр зүйлийг өгсөн тал өөрийн зардлаар арилгана.`
        : t.is("after", AS_IS)
          ? "Хүлээж авсны дараа доголдол гарвал өгсөн тал нь хариуцахгүй. Харин мэдсээр байж нуусан бол хариуцна."
          : "Эзэн солигдсоноос хойш 6 сарын дотор, анхнаасаа байсан доголдол илэрвэл авсан тал нь засуулах, солиулах, зардлаа авах эсвэл гэрээгээ цуцлахыг шаардаж болно.",
      ...(shopSells(t.get)
        ? [`${biz.N} ийм зүйл зардаг бизнестэй тул доголдлыг 30 хоногийн дотор засна. Хүндэтгэх шалтгаангүйгээр хоцорвол хоног бүрд тэр зүйлийн үнийн 0,1 хувийн алданги төлнө.${shortWarranty(t.get) ? ` ${buyer.N} хувийн хэрэгцээндээ авсан бол баталгаа дууссан ч эзэн болсноосоо хойш 6 сар хүртэл анхнаасаа байсан доголдлыг засуулж болно.` : ""}`]
        : []),
    ];
  },
  warnings(t) {
    const shop = shopSells(t.get) && t.is("shop", t.me("a") ? SHOP_A : SHOP_B);
    return [
      { text: "Өгч байгаа зүйлийнхээ гэмтэл, дутагдлаас мэдэж байгаагаа бүгдийг хэлж, гэрээнд бичээрэй. Нуувал «хариуцахгүй» гэж тохирсон ч хариуцлага хүлээнэ.", law: "257.1" },
      { text: `Авах зүйлээ сайн шалгаарай. Хүлээж авах үед харагдаж байсан гэмтлийг ${t.is("after", AS_IS) ? "" : "хүлээлцэх хуудсанд бичүүлээгүй бол "}дараа нь нэхэх эрхгүй болно.`, law: "255.1.1" },
      ...(trades(t.get, t.side) ? [{ text: "Бизнесийнхээ хэрэгцээнд авсан зүйлээ шууд шалгаарай. Нэн даруй шалгаагүй бол дараа нь гэмтэл, доголдлоор шаардлага гаргах эрхээ алдана.", law: "255.1.2" }] : []),
      ...(t.is("after", AS_IS) ? [{ text: "Дараа нь гарсан засварын зардлыг та өөрөө гаргана. Мэдлэгтэй хүнээр шалгуулаад аваарай.", law: "257.1" }] : []),
      ...(shop ? [{ text: "Та ийм зүйл зардаг бизнестэй тул хэрэглэгчийн хуулиар олгосон эрхийг гэрээгээр багасгаж болохгүй. Тийм нөхцөл хүчингүй.", law: "HEHT-11.2" }] : []),
    ];
  },
};

const costs: Part = {
  questions: [askChoice("costs", "Нотариат, бүртгэл, нэр шилжүүлэх зардлыг яаж төлөх вэ?", "Шилжүүлэх зардал", [EACH, HALF], { skip: (get) => !anyReal(get) })],
  clauses(c) {
    if (!anyReal(c.get)) return anyKind(c.get, CAR) ? [{ key: "costs", text: "Машины нэр шилжүүлэхэд гарах хураамж, зардлыг тухайн машиныг авсан тал төлнө.", law: ["245.1"] }] : [];
    const what = anyKind(c.get, CAR) ? "Нотариат, улсын бүртгэл, машины нэр шилжүүлэлтийн хураамж, зардлыг" : "Нотариат, улсын бүртгэлийн хураамж, зардлыг";
    return [{ key: "costs", text: `${what} ${c.is("costs", HALF) ? "талууд тэнцүү хувааж төлнө" : "тал бүр өөрийн авч байгаа хөрөнгөд ногдохоор нь төлнө"}.`, law: ["245.2"] }];
  },
  explain: (t) =>
    anyReal(t.get)
      ? [t.is("costs", HALF) ? "Шилжүүлэх бүх зардлыг хоёулаа тэнцүү хувааж төлнө." : "Тал бүр авч байгаа зүйлээ өөрийн нэр дээр шилжүүлэх зардлыг төлнө."]
      : anyKind(t.get, CAR)
        ? ["Машины нэр шилжүүлэх зардлыг тэр машиныг авсан тал төлнө."]
        : [],
};

const INSPECT: Extra = {
  option: "Авахаасаа өмнө мэргэжлийн хүнээр үзүүлнэ",
  key: "inspect",
  clause: () => "Тал бүр авах хөрөнгөө хүлээн авахаас өмнө өөрийн зардлаар мэргэжлийн хүн, байгууллагаар үзүүлж болно. Нөгөө тал үүнд саад болохгүй, үзүүлэх боломжоор хангана.",
  explain: () => "Авах зүйлээ хүлээж авахаас өмнө өөрийн зардлаар мэргэжлийн хүнээр үзүүлж болно.",
};
const RETURN: Extra = {
  option: "Таарахгүй бол 3 хоногийн дотор буцааж солино",
  key: "return",
  clause: (c) => `Тал бүр хөрөнгийг хүлээн авснаас хойш 3 хоногийн дотор солилцоог буцаахыг нөгөө талдаа бичгээр, эсхүл мессежээр мэдэгдэж болно. Энэ тохиолдолд талууд авсан хөрөнгөө гэмтээгүй, байсан хэвээр нь, авсан мөнгөө бүтнээр нь мэдэгдсэн өдрөөс хойш 3 хоногийн дотор буцааж өгнө. Буцаах ${anyKind(c.get, CAR) ? "тээвэр, машины нэрийг буцааж шилжүүлэх" : "тээврийн"} зардлыг буцаахыг хүссэн тал төлнө.`,
  law: ["189.1", "205.1"],
  explain: () => "Аль ч тал 3 хоногийн дотор шалтгаан хэлэхгүйгээр солилцоогоо буцааж болно.",
};
/** Байр, газар бүртгэгдсэний дараа хоног тоолж буцаах боломжгүй тул буцаах нөхцөлийг зөвхөн хөдлөх зүйлд санал болгоно */
const extrasFor = (list: Extra[], id: string, skip: (get: Get) => boolean): Part => {
  const p = extras(list, { id });
  return { ...p, questions: p.questions!.map((q) => ({ ...q, skip })) };
};

const late: Part = {
  questions: penaltyQuestions("Зүйлээ өгөх, зөрүүгээ төлөх нь хоцорвол алданги тооцох уу?", "Хуулиар хоногт 0,5 хувиас ихгүй. Хоёр талд адил үйлчилнэ."),
  clauses(c) {
    const out: ClauseSource[] = [];
    if (c.yes("penalty")) {
      const rate = percent(c.get("penaltyRate"));
      out.push(
        { key: "penalty", text: `Аль нэг тал хөрөнгөө хугацаанд нь хүлээлгэн өгөөгүй бол хоцорсон хоног тутамд өгөөгүй хөрөнгийнхөө энэ гэрээнд заасан үнийн ${rate} хувиар тооцсон алданги төлнө.${pays(c.get) ? ` Зөрүүг хугацаанд нь төлөөгүй бол ${who(c, payer(c.get)).N} хоцорсон хоног тутамд хугацаа хэтэрсэн дүнгийн ${rate} хувиар тооцсон алданги төлнө.` : ""}`, law: ["232.3", "232.6"] },
        { key: "cap", text: "Алдангийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
      );
    } else if (shopSells(c.get)) out.push({ key: "noPenalty", text: "Талууд доголдлыг арилгах хугацаа хэтэрсэнд төлөх алдангиас өөр анз (торгууль, алданги) тохироогүй. Тэр алдангийн нийт дүн тухайн хөрөнгийн энэ гэрээнд заасан үнийн 50 хувиас хэтрэхгүй.", law: ["232.4", "232.7"] });
    else out.push({ key: "noPenalty", text: "Талууд энэ гэрээгээр анз (торгууль, алданги) тохироогүй.", law: ["232.7"] });
    if (later(c.get)) {
      const [P, R] = [who(c, payer(c.get)), who(c, flip(payer(c.get)))];
      out.push({ key: "unpaid", text: `${P.N} зөрүүг хугацаанд нь төлөөгүй бол ${R.N} бичгээр нэмэлт хугацаа өгнө. Энэ хугацаанд ч төлөөгүй бол ${R.N} гэрээнээс татгалзаж, учирсан хохирол, зардлаа шаардах эрхтэй.`, law: ["225.1", "264.1", "264.2"] });
    }
    return out;
  },
  explain(t) {
    if (!t.yes("penalty")) return [`${shopSells(t.get) ? "Зүйлээ өгөх, мөнгөө төлөх хугацаа хоцорсон" : "Хоцорсон"} ч алданги тооцохгүй. Харин учирсан хохирлыг нэхэж болно.`];
    return [`Хоцорсон тал хоног бүрд ${percent(t.get("penaltyRate"))} хувийн алданги төлнө. Хоцорсон ${mnt(1_000_000)} тутамд энэ нь хоногт ${mnt(Math.round(t.num("penaltyRate") * 10_000))}. Нийт алданги биелүүлээгүй үүргийн үнийн талаас хэтрэхгүй.`];
  },
  warnings: (t) =>
    t.yes("penalty")
      ? [{ text: "Алданги таны нөхцөлд хэт өндөр болсон бол шүүхээс багасгахыг хүсэж болно.", law: "232.8" }]
      : [
          shopSells(t.get)
            ? { text: "Зүйлээ өгөх, мөнгөө төлөх хугацаа хоцорсонд алданги тохироогүй. Тэгвэл нөгөө талаасаа зөвхөн учирсан хохирлоо нотолж нэхэмжилнэ.", law: "232.7" }
            : { text: "Алданги тохироогүй тул нөгөө тал хоцорсон ч та алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.", law: "232.7" },
        ],
};
/** Буцаах бол хоёулаа зэрэг буцаана (205.7). Буцааж өгөх зүйл нь үгүй болсон бол гэрээнд тохирсон үнээр нь тооцно (205.2) */
const undoPrice: Part = {
  clauses: (c) => [
    { key: "undoTogether", text: `Гэрээнээс татгалзсан, эсхүл гэрээг цуцалсан үед талууд авсан зүйлээ нэгэн зэрэг буцаана.${anyReal(c.get) || anyKind(c.get, CAR) ? " Шинэ өмчлөгчийн нэр дээр бүртгүүлсэн хөрөнгийн бүртгэлийг хамтран буцааж шилжүүлнэ." : ""}`, law: ["205.1", "205.7"] },
    { key: "undoPrice", text: "Ийм үед авсан хөрөнгөө биетээр нь буцааж өгөх боломжгүй болсон тал түүний энэ гэрээнд заасан үнийг мөнгөөр төлнө. Хөрөнгө нь түүнийг өгсөн талын буруугаас устсан, гэмтсэн бол, эсхүл хүлээн авсан тал зохих ёсоор хадгалж, хамгаалсаар байхад устсан, гэмтсэн бол энэ төлбөрийг төлөхгүй.", law: ["205.2", "205.4.2", "205.4.3"] },
  ],
};

export const barter = notaryChange(contract({
  type: "barter",
  title: "АРИЛЖААНЫ ГЭРЭЭ",
  basis: "Иргэний хуулийн 274 дүгээр зүйлийг",
  roles: { a: FIRST, b: SECOND },
  side: { a: FIRST, b: SECOND, label: "Та гэрээнд аль тал болж бичигдэх вэ?", help: "Хоёр тал адил эрх, үүрэгтэй тул алийг нь ч сонгож болно. Дараагийн асуултад «та» болон «нөгөө тал» гэж хэлнэ." },
  first: [start],
  order: ["giveA", "plotA", "giveB", "plotB", "also", "alsoKind", "ownerA", "ownerB", "kid", "rights", "citizen", "valueA", "valueB", "alsoValue", "diff", "diffPay", "diffDays", "diffParts", "diffFirst", "title", "swap", "day", "dayA", "dayB", "plate", "defects", "shop", "after", "warrantyDays", "costs"],
  sections: [
    { key: "subject", heading: "Солилцох хөрөнгө", parts: [subject] },
    { key: "price", heading: "Үнэ, зөрүү", parts: [difference] },
    { key: "handover", heading: "Солилцох, шилжүүлэх", parts: [handover, special] },
    { key: "quality", heading: "Чанар, доголдол", parts: [quality] },
    { key: "costs", heading: "Зардал", parts: [costs] },
    { key: "extras", heading: "Нэмж тохирсон зүйл", parts: [extrasFor([INSPECT, CONTACT], "extrasReal", (get) => !anyReal(get)), extrasFor([{ ...INSPECT, key: "inspectThing" }, RETURN, { ...CONTACT, key: "contactThing" }], "extras", anyReal)] },
    { key: "breach", heading: "Үүргээ зөрчсөн үед", parts: [late, liability({ end: "татгалзах" }), undoPrice] },
  ],
  check: (a) => (a.swap === SPLIT && a.dayA && a.dayA === a.dayB ? { id: "dayB", message: "Хоёр өдөр ижил байна. Нэг өдөр солилцох бол «Дараа, нэг өдөр хоёулаа» гэдгийг сонгоорой." } : null),
  copies: COPIES,
  sample: {
    giveA: CAR,
    plotA: PLOT_OWN,
    giveB: CAR,
    plotB: PLOT_OWN,
    ownerA: OWN,
    ownerB: OWN,
    also: ALSO_NO,
    kid: "Үгүй",
    rights: FREE,
    citizen: YES,
    valueA: "40000000",
    valueB: "35000000",
    alsoValue: "3000000",
    diff: PAY,
    diffPay: AT_SWAP,
    diffDays: "30",
    diffParts: "6",
    diffFirst: "2027-03-01",
    title: OWN_AFTER,
    swap: ONE_DAY,
    day: "2027-02-01",
    dayA: "2027-02-01",
    dayB: "2027-02-10",
    plate: PLATE_WITH,
    defects: "Үгүй",
    shop: SHOP_NONE,
    after: BY_LAW,
    warrantyDays: "30",
    costs: EACH,
    penalty: YES,
    penaltyRate: "0.1",
  },
  situationExamples: ["Нэгдүгээр тал машины өвлийн дугуйг хамт өгнө.", "Хоёрдугаар тал байрны тавилгыг хамт үлдээнэ."],
}), anyReal);
