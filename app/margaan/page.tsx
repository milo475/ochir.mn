import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { Wizard } from "@/components/gomdol/v2/Wizard";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen } from "@/lib/gomdol/service";
import { Hit } from "@/components/stats/Hit";

export const dynamic = "force-dynamic";

const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

/** «Гэрээ хийсэн» хаалга (2-р шат): гэрээгээ оруулж асуултад хариулахад тайлан, шаардлага, нэхэмжлэл */
export default async function MargaanPage() {
  const d = getGomdolDeps();
  const { open } = await gomdolOpen(d, "signed");
  const price = d.signedPriceMnt ?? 25000;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Hit k="view:/margaan" />
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Гэрээ хийсэн, асуудал гарсан</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-base">
          Гэрээгээ зургаар эсвэл PDF-ээр оруулаад асуултад хариулна. Төлбөрөө ({priceText(price)}) төлөхөд AI гэрээг уншиж, холбогдох заалтыг иш татсан тайлан,
          эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэлийг бэлдэнэ. Та уншаад, нөхөөд өөрөө өгнө.
        </p>
      </div>
      {open ? (
        <div className="card p-5 sm:p-8">
          <Wizard priceMnt={price} door="signed" />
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
