import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { DraftWizard } from "@/components/bichuuleh/DraftWizard";
import { Hit } from "@/components/stats/Hit";
import { tg } from "@/data/prices";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftOpen } from "@/lib/bichuuleh/service";

export const dynamic = "force-dynamic";

/** BICHUULEH_ENABLED=1 болтол хаалттай; сайтын цэс, нүүрэнд холбоосгүй */
export default async function DraftFormPage() {
  const d = getDraftDeps();
  const { open, reason } = await draftOpen(d);
  if (!open) {
    return (
      <div className="card mx-auto max-w-3xl p-5 sm:p-8" role="status">
        <h1 className="text-xl font-bold">Гэрээ бичүүлэх</h1>
        <p className="mt-2 text-[15px] leading-relaxed">{reason === "disabled" ? "Энэ үйлчилгээ хараахан нээгдээгүй байна." : "Уучлаарай, үйлчилгээ одоогоор ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу."}</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Hit k="view:/geree-bichuuleh" />
      <InAppHint />
      <FormIntro
        title="Гэрээ бичүүлэх"
        lead="Асуултад нэг нэгээр нь хариулаарай. Хуулийн үндэслэлтэй, гарын үсэг зурахад бэлэн гэрээ, энгийн тайлбарын хамт авна."
        price={tg(d.priceMnt)}
        time="Асуултад 5 орчим минут, бичихэд 1–3 минут"
        get="Гэрээ, хавсралт (PDF), тайлбар"
        wrong={{ q: "Бэлэн гэрээ байгаа юу?", href: "/geree", label: "Гэрээ шалгуулах" }}
      />
      <div className="card p-5 sm:p-8">
        <DraftWizard mode="create" priceMnt={d.priceMnt} />
      </div>
    </div>
  );
}
