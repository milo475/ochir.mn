import Link from "next/link";
import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { DraftWizard } from "@/components/bichuuleh/DraftWizard";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { draftConfig } from "@/lib/bichuuleh/config";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftOpen } from "@/lib/bichuuleh/service";
import { passOffer } from "@/lib/pass/offer";
import { draftTypeParam, type TypeQuery } from "@/lib/home/type-param";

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
  const type = draftTypeParam((await searchParams).type);
  const offer = await passOffer();
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={type} />
      <FormIntro
        title="Гэрээ бичүүлэх"
        lead="Асуултад нэг нэгээр нь хариулаарай. Хуулийн үндэслэлтэй, гарын үсэг зурахад бэлэн гэрээ, энгийн тайлбарын хамт авна."
        price={tg(d.priceMnt)}
        time="Асуултад 5 орчим минут, бичихэд 1–3 минут"
        get="Гэрээ, хавсралт (PDF), тайлбар"
        wrong={{ q: "Бэлэн гэрээ байгаа юу?", href: "/geree", label: "Гэрээ шалгуулах" }}
        more="/services/geree-bichuuleh"
      />
      <PassHint offer={offer} />
      <div className="card p-5 sm:p-8">
        <DraftWizard mode="create" priceMnt={d.priceMnt} preset={type} inPass={offer.left > 0} />
      </div>
    </div>
  );
}
