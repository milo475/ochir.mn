import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormIntro } from "@/components/FormIntro";
import { ClauseForm } from "@/components/zaalt/ClauseForm";
import { tg } from "@/data/prices";
import { getDeps } from "@/lib/geree/deps";
import { contractTypeParam, type TypeQuery } from "@/lib/home/type-param";
import { clauseConfig, PER_IP } from "@/lib/zaalt/config";
import { clauseOpen } from "@/lib/zaalt/deps";

export const dynamic = "force-dynamic";

const description = "Гэрээнийхээ эргэлзэж байгаа нэг заалтыг хуулж тавиарай. Хуультай тулгасан дүрмээр шалгаж, юунд анхаарах, яаж засуулахыг үнэгүй хэлж өгнө.";
export const metadata: Metadata = {
  title: "Гэрээний нэг заалтаа үнэгүй шалгуулах",
  description,
  alternates: { canonical: "/zaalt" },
  openGraph: { title: "Гэрээний нэг заалтаа үнэгүй шалгуулах | Vexo", description, url: "/zaalt" },
};

export default async function ClausePage({ searchParams }: { searchParams: TypeQuery }) {
  if (!clauseConfig().enabled) notFound();
  const type = contractTypeParam((await searchParams).type);
  const { pricing } = getDeps();
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-8">
        <FormIntro
          title="Нэг заалтаа үнэгүй шалгуулах"
          lead="Гэрээнээсээ эргэлзэж байгаа нэг заалтаа хуулж тавиарай. Юунд анхаарах, хуульд юу гэж заасан, яаж засуулахыг хэлж өгнө."
          price="Үнэгүй"
          time="Ихэвчлэн нэг минут хүрэхгүй"
          get={`Нэг заалтын тайлбар, засах үг. Өдөрт ${PER_IP} хүртэл`}
          wrong={{ q: "Бүтэн гэрээгээ шалгуулах уу?", href: "/geree", label: `Гэрээ шалгах, ${tg(pricing.baseMnt)}-өөс` }}
        />
        {(await clauseOpen()) ? (
          <div className="card p-5 sm:p-8">
            <ClauseForm initialType={type} fromMnt={pricing.baseMnt} />
          </div>
        ) : (
          <div className="card p-5 sm:p-8" role="status">
            <h2 className="text-xl font-bold">Түр хаалттай</h2>
            <p className="mt-2 text-[15px] leading-relaxed">Уучлаарай, үнэгүй шалгалт түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
          </div>
        )}
      </div>
    </div>
  );
}
