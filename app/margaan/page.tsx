import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { Wizard } from "@/components/gomdol/v2/Wizard";
import { tg } from "@/data/prices";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen } from "@/lib/gomdol/service";
import { complaintTypeParam, type TypeQuery } from "@/lib/home/type-param";
import { Hit } from "@/components/stats/Hit";

export const dynamic = "force-dynamic";

/** «Гэрээ хийсэн» хаалга (2-р шат): гэрээгээ оруулж асуултад хариулахад тайлан, шаардлага, нэхэмжлэл */
export default async function MargaanPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getGomdolDeps();
  const { open } = await gomdolOpen(d, "signed");
  const price = d.signedPriceMnt ?? 25000;
  const type = complaintTypeParam((await searchParams).type, "signed");
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Hit k="view:/margaan" />
      <InAppHint type={type} />
      <FormIntro
        title="Гэрээ хийсэн, асуудал гарсан"
        lead="Гэрээгээ зураг эсвэл PDF-ээр оруулаад асуултад хариулаарай. AI гэрээг уншиж, холбогдох заалтыг иш татсан бичгүүдийг бэлдэж өгнө. Та уншиж шалгаад, өөрөө өгөөрэй."
        price={tg(price)}
        time="Асуултад 10 орчим минут, бичихэд 2–5 минут"
        get="Тайлан, нөгөө талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл"
        wrong={{ q: "Бичгээр хийсэн гэрээ байхгүй юу?", href: "/gomdol", label: "«Гэрээ хийгээгүй» хэсэг рүү" }}
        more="/services/gomdol"
      />
      {open ? (
        <div className="card p-5 sm:p-8">
          <Wizard priceMnt={price} door="signed" preset={type} />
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
