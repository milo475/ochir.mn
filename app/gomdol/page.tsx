import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { Wizard } from "@/components/gomdol/v3/Wizard";
import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { gomdolConfig } from "@/lib/gomdol/config";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolClosed, gomdolOpen } from "@/lib/gomdol/service";
import { papersOpen } from "@/lib/bichuuleh/open";
import { passOffer } from "@/lib/pass/offer";
import { complaintParam, type TypeQuery } from "@/lib/home/type-param";

export const dynamic = "force-dynamic";

export default async function GomdolFormPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getGomdolDeps();
  const [{ open }, offer, papers, shut] = await Promise.all([gomdolOpen(d), passOffer(), papersOpen(), gomdolClosed(d)]);
  const pick = complaintParam(await searchParams);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={pick?.card} name={pick?.name} />
      <FormIntro
        title="Гэрээ хийгээгүй, асуудал гарсан"
        lead="Юу болсныг асуултад нэг нэгээр нь хариулж хэлээрэй. Бичгүүдийг тань хуультай тулгасан бэлэн заалтаас шууд гаргана, өдөр шөнийн аль ч цагт. Та уншиж шалгаад, өөрөө өгөөрэй."
        price={tg(d.priceMnt)}
        time="Асуултад 10 орчим минут. Төлмөгц бичиг тань шууд гарна"
        get="Тайлан, нөгөө талд өгөх шаардах бичиг, шүүхэд өгөх нэхэмжлэл. Хэрэгтэй бол байгууллагад өгөх гомдол"
        wrong={gomdolConfig().margaanEnabled ? { q: "Бичгээр хийсэн гэрээтэй юу?", href: "/margaan", label: "«Гэрээ хийсэн» хэсэг рүү" } : undefined}
        more="/services/gomdol"
      />
      {open && <PassHint offer={offer} />}
      {open ? (
        <div className="card p-5 sm:p-8">
          <Wizard mode="create" priceMnt={d.priceMnt} pick={pick} closed={shut.map(({ kind, option, from }) => ({ kind, option, from }))} papers={papers} inPass={offer.left > 0} />
        </div>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Түр хаалттай</h2>
          <p className="mt-2 text-[15px] leading-relaxed">Уучлаарай, гомдол бичих үйлчилгээ одоогоор ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
        </div>
      )}
      <SavedComplaints />
    </div>
  );
}
