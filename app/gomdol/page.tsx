import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { ComplaintForm } from "@/components/gomdol/ComplaintForm";
import { Wizard } from "@/components/gomdol/v2/Wizard";
import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { gomdolConfig } from "@/lib/gomdol/config";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen } from "@/lib/gomdol/service";
import { papersOpen } from "@/lib/bichuuleh/open";
import { passOffer } from "@/lib/pass/offer";
import { complaintTypeParam, type TypeQuery } from "@/lib/home/type-param";

export const dynamic = "force-dynamic";

export default async function GomdolFormPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getGomdolDeps();
  const [{ open }, offer, papers] = await Promise.all([gomdolOpen(d), passOffer(), papersOpen()]);
  const type = complaintTypeParam((await searchParams).type, "none");
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={type} />
      <FormIntro
        title={d.v2 ? "Гэрээ хийгээгүй, асуудал гарсан" : "Гомдол бичүүлэх"}
        lead={
          d.v2
            ? "Юу болсныг асуултад нэг нэгээр нь хариулж хэлээрэй. AI хуулийн үндэслэлтэй бичгүүдийг бэлдэж өгнө. Та уншиж шалгаад, өөрөө өгөөрэй."
            : "Юу болсноо энгийнээр бичээд төлбөрөө төлөхөд AI хуулийн үндэслэлтэй албан гомдол бэлдэнэ. Та уншаад, засаад өөрөө илгээгээрэй."
        }
        price={tg(d.priceMnt)}
        time={d.v2 ? "Асуултад 10 орчим минут, бичихэд 2–4 минут" : "Төлсний дараа хэдэн минут"}
        get={d.v2 ? "Тайлан, нөгөө талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл" : "Албан гомдол"}
        wrong={d.v2 && gomdolConfig().margaanEnabled ? { q: "Бичгээр хийсэн гэрээтэй юу?", href: "/margaan", label: "«Гэрээ хийсэн» хэсэг рүү" } : undefined}
        more="/services/gomdol"
      />
      {open && <PassHint offer={offer} />}
      {open ? (
        <div className="card p-5 sm:p-8">
          {d.v2 ? <Wizard priceMnt={d.priceMnt} preset={type} papers={papers} inPass={offer.left > 0} /> : <ComplaintForm priceMnt={d.priceMnt} inPass={offer.left > 0} />}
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
