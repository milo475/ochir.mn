import { PAPERS } from "@/lib/geree/check/topics/general";
import type { CheckCtx, Topic } from "@/lib/geree/check/types";

/** Сургалт, эмнэлэг, гадаад зуучлал, аялал, тээврийн багцад дундаа хэрэглэх хэсгүүд */

export const reader = (c: CheckCtx) => c.me === "a";

/** Хүний зураг, бичлэгийг зар сурталчилгаанд хэрэглэх. `whose` — зурагт орох хүнийг нэрлэх үг: «таны», «таны, хүүхдийн» */
export const image = (whose: string, extra: Partial<Topic> = {}): Topic => ({
  id: "image",
  label: "Зураг, бичлэг ашиглах",
  find: "Permission to take or publish photos, video or voice recordings of the person or the child: for advertising, a website or social media. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "what the clause says about consent",
      options: [
        { id: "free", label: "Гарын үсэг зурснаар зөвшөөрнө", ask: "the person agrees by signing this contract, or the other side may use them without asking" },
        { id: "ask", label: "Тухай бүр асууна, эсвэл хориглоно", ask: "they are used only after a separate consent, or their use is forbidden" },
      ],
    },
  ],
  note: "Хүний зургийг зөвшөөрөлгүй нийтэлснээс гэм хор учирсан бол тэр хүн гэм хорыг арилгуулахыг шаардаж болно гэж хуульд заасан.",
  law: ["21.5"],
  also: "зураг бичлэг видео сурталчилгаа фэйсбүүк",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "free"),
      title: "Зураг, бичлэг ашиглахыг урьдчилж зөвшөөрүүлж байна",
      explain: `Гарын үсэг зурснаар ${whose} зураг, бичлэгийг ашиглахыг зөвшөөрсөн болно. Хувийн мэдээлэл ашиглуулах зөвшөөрөл авахдаа ямар зорилгоор, хэдий хугацаанд ашиглах, нийтэд ил болгох эсэхээ танилцуулна, зөвшөөрлөө та хэдийд ч цуцалж болно гэж хуульд заасан.`,
      advice: "Хүсэхгүй бол энэ заалтыг хасуулаарай. Зөвшөөрөх бол хаана, ямар зорилгоор, хэр удаан ашиглахыг нь бичүүлээрэй.",
      text: (_, c) => `${c.You.N} ${c.Me.G} зураг, бичлэгийг зөвхөн тухай бүр бичгээр авсан зөвшөөрлийн дагуу ашиглана. ${c.Me.N} зөвшөөрлөө цуцалбал ${c.You.n} түүнийг цаашид ашиглахгүй.`,
      law: ["L16390288615991-4.1.11", "L16390288615991-8.2.1", "L16390288615991-8.2.4", "L16390288615991-8.2.5", "L16390288615991-8.7"],
    },
  ],
  ...extra,
});

/**
 * Бичиг баримтын эхийг авч үлдэх. Хуульд торгох нь зөвхөн барьцаалсан, барьцаалуулсан үйлдэл (L12695-15.24#2): хувийн хэрэгт
 * хадгалах, бүртгэлд түр авахыг барьцаа гэж хэлж болохгүй тул зорилгоор нь ялгана. Иргэний үнэмлэхийг бусдад шилжүүлэхийг ч хориглосон.
 */
export const HELD: Topic = {
  ...PAPERS,
  fields: [
    ...PAPERS.fields!,
    {
      id: "why",
      kind: "choice",
      label: "Юунд зориулж",
      ask: "what the document is kept for",
      options: [
        { id: "pledge", label: "Барьцаанд", ask: "as a pledge or security (барьцаа), so that the person pays, comes back or keeps to the contract" },
        { id: "keep", label: "Зүгээр хадгална, бүртгэлд авна", ask: "for the file, a registration or safe keeping, or no purpose is stated" },
      ],
    },
  ],
  rules: [
    PAPERS.rules![0]!,
    { ...PAPERS.rules![1]!, when: (f) => f.is("what", "pass") && f.is("why", "pledge") },
    {
      id: "hold",
      level: "care",
      when: (f) => f.is("who", "a") && f.is("what", "pass") && !f.is("why", "pledge"),
      title: (_, c) => `${c.B.N} паспорт, гэрчилгээний эхийг авч үлдэхээр байна`,
      explain: (_, c) =>
        reader(c)
          ? "Яаралтай хэрэг гарахад баримт тань гарт байхгүй байж болзошгүй. Гадаад паспорт, улсын бүртгэлийн гэрчилгээг барьцаалсан, барьцаалуулсан хүн, байгууллагыг торгохоор хуульд заасан тул энэ нь барьцаа биш гэдгийг тодруулаарай."
          : "Гадаад паспорт, улсын бүртгэлийн гэрчилгээг барьцаалсан хүн, байгууллагыг торгохоор хуульд заасан. Ямар зорилгоор, хэдий хугацаанд авахаа бичээгүй бол барьцаалсан гэж ойлгогдож болзошгүй.",
      advice: (_, c) => (reader(c) ? "Хуулбарыг нь өгч, эхийг нь үзүүлээд буцааж авахаар засуулаарай." : "Эхийг нь үзээд буцааж өгч, хуулбарыг нь хадгалахаар засаарай."),
      text: (_, c) => `${c.B.N} бичиг баримтын эхтэй танилцаад буцаан өгч, зөвхөн хуулбарыг хадгална.`,
      law: ["L12695-15.24#2"],
    },
    PAPERS.rules![2]!,
  ],
};
