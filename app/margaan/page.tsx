import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { Wizard } from "@/components/gomdol/v3/Wizard";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolClosed, gomdolOpen } from "@/lib/gomdol/service";
import { papersOpen } from "@/lib/bichuuleh/open";
import { passOffer } from "@/lib/pass/offer";
import { complaintParam, type TypeQuery } from "@/lib/home/type-param";

export const dynamic = "force-dynamic";

/** «Гэрээ хийсэн» хаалга: «Гомдол бичих»-тэй ижил маягт, дээр нь гэрээгээ оруулна */
export default async function MargaanPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getGomdolDeps();
  const [{ open }, offer, papers, shut] = await Promise.all([gomdolOpen(d, "signed"), passOffer(), papersOpen(), gomdolClosed(d)]);
  const price = d.signedPriceMnt ?? 25000;
  const pick = complaintParam(await searchParams);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={pick?.card} name={pick?.name} />
      <FormIntro
        title="Гэрээ хийсэн, асуудал гарсан"
        lead="Юу болсныг асуултад хариулж хэлээд, гэрээгээ зураг эсвэл PDF-ээр оруулаарай. AI гэрээг уншиж, заалтуудыг нь олно. Бичгүүдийг тань хуультай тулгасан бэлэн заалтаас гаргана, гэрээнийхээ аль заалтыг оруулахаа та сонгоно."
        price={tg(price)}
        time="Асуултад 10 орчим минут. Төлсний дараа гэрээг уншихад хэдэн минут"
        get="Гэрээний тайлан, нөгөө талд өгөх шаардах бичиг, шүүхэд өгөх нэхэмжлэл. Хэрэгтэй бол байгууллагад өгөх гомдол"
        wrong={{ q: "Бичгээр хийсэн гэрээ байхгүй юу?", href: "/gomdol", label: "«Гэрээ хийгээгүй» хэсэг рүү" }}
        more="/services/gomdol"
      />
      {open && <PassHint offer={offer} />}
      {open ? (
        <div className="card p-5 sm:p-8">
          <Wizard mode="create" door="signed" priceMnt={price} pick={pick} closed={shut.map(({ kind, option, from }) => ({ kind, option, from }))} papers={papers} inPass={offer.left > 0} />
        </div>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Удахгүй нээгдэнэ</h2>
          <p className="mt-2 text-[15px] leading-relaxed">«Гэрээ хийсэн» хэсэг одоогоор нээгдээгүй байна. Бичгээр гэрээгүй маргаанд «Гомдол бичих» хэсгийг ашиглаарай.</p>
        </div>
      )}
      <SavedComplaints />
    </div>
  );
}
