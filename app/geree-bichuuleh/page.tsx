import Link from "next/link";
import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { DraftWizard } from "@/components/bichuuleh/DraftWizard";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { draftConfig } from "@/lib/bichuuleh/config";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { closedTypes, draftOpen } from "@/lib/bichuuleh/service";
import { passOffer } from "@/lib/pass/offer";
import { draftParam, type TypeQuery } from "@/lib/home/type-param";

export const dynamic = "force-dynamic";

/** BICHUULEH_ENABLED=1 болтол хаалттай; тэр үед сайтын цэс, нүүрэнд ч холбоосгүй */
export default async function DraftFormPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getDraftDeps();
  const { open, reason } = await draftOpen(d);
  if (!open) {
    return (
      <div className="card mx-auto max-w-3xl p-5 sm:p-8" role="status">
        <h1 className="text-xl font-bold">Гэрээ бичүүлэх</h1>
        <p className="mt-2 text-[15px] leading-relaxed">
          {reason !== "disabled" ? (
            "Уучлаарай, үйлчилгээ одоогоор ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу."
          ) : draftConfig().launched ? (
            <>
              Энэ үйлчилгээ түр хаалттай байна. Өмнө захиалсан гэрээгээ анх захиалсан утас, хөтөч дээрээ{" "}
              <Link href="/minii-bichig" className="link">
                Миний бичгүүд
              </Link>{" "}
              хэсгээс нээж болно.
            </>
          ) : (
            "Энэ үйлчилгээ хараахан нээгдээгүй байна."
          )}
        </p>
      </div>
    );
  }
  const [query, shut, offer] = await Promise.all([searchParams, closedTypes(d), passOffer()]);
  const asked = draftParam(query);
  // Хууль нь өөрчлөгдөж түр зогссон төрлийн холбоосоор орвол жагсаалтаас эхэлнэ: шалтгаан нь тэнд бичээстэй
  const preset = asked && shut.some((c) => c.type === asked.type && !c.about) ? null : asked;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={preset?.type} name={preset?.name} />
      <FormIntro
        title="Гэрээ, бичиг бичүүлэх"
        lead="Асуултад нэг нэгээр нь хариулаарай. Хуультай тулгасан бэлэн заалтаас таны нөхцөлөөр гэрээ, нэхэмжлэл, гомдол, итгэмжлэл шууд гарна. Энгийн тайлбар нь хамт очно."
        price={tg(d.priceMnt)}
        time="Асуултад 5 орчим минут, төлмөгц шууд гарна"
        get="Гэрээ, хавсралт (PDF), тайлбар"
        wrong={{ q: "Бэлэн гэрээ байгаа юу?", href: "/geree", label: "Гэрээ шалгуулах" }}
        more="/services/geree-bichuuleh"
      />
      <PassHint offer={offer} />
      <div className="card p-5 sm:p-8">
        <DraftWizard mode="create" priceMnt={d.priceMnt} preset={preset} closed={shut.map(({ type, about, from }) => ({ type, about, from }))} inPass={offer.left > 0} />
      </div>
    </div>
  );
}
