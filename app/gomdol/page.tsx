import Link from "next/link";
import { ComplaintForm } from "@/components/gomdol/ComplaintForm";
import { Wizard } from "@/components/gomdol/v2/Wizard";
import { SavedComplaints } from "@/components/gomdol/SavedComplaints";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen } from "@/lib/gomdol/service";
import { Hit } from "@/components/stats/Hit";

export const dynamic = "force-dynamic";

export default async function GomdolFormPage() {
  const d = getGomdolDeps();
  const { open } = await gomdolOpen(d);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Hit k="view:/gomdol" />
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{d.v2 ? "Гомдол, нэхэмжлэл бичүүлэх" : "Гомдол бичүүлэх"}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-base">
          {d.v2
            ? "Асуултад алхам алхмаар хариулаад төлбөрөө төлөхөд AI таны байдлыг тайлбарласан тайлан, эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэлийг бэлдэнэ. Та уншаад, нөхөөд өөрөө өгнө."
            : "Юу болсноо энгийнээр бичээд төлбөрөө төлөхөд AI хуулийн үндэслэлтэй албан гомдол бэлдэнэ. Та уншаад, засаад өөрөө илгээнэ."}{" "}
          <Link href="/services/gomdol" className="link">
            Дэлгэрэнгүй
          </Link>
        </p>
      </div>
      {open ? (
        <div className="card p-5 sm:p-8">
          {d.v2 ? <Wizard priceMnt={d.priceMnt} /> : <ComplaintForm priceMnt={d.priceMnt} />}
        </div>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Түр хаалттай</h2>
          <p className="mt-2 text-[15px] leading-relaxed">Гомдол бичих үйлчилгээ одоогоор ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
        </div>
      )}
      <SavedComplaints />
    </div>
  );
}
