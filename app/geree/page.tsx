import { FormIntro } from "@/components/FormIntro";
import { InAppHint } from "@/components/InAppHint";
import { SavedChecks } from "@/components/geree/SavedChecks";
import { UploadForm } from "@/components/geree/UploadForm";
import { PassHint } from "@/components/pass/PassHint";
import { tg } from "@/data/prices";
import { draftConfig } from "@/lib/bichuuleh/config";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { tierLabels } from "@/lib/geree/price";
import { gereeOpen } from "@/lib/geree/service";
import { clauseConfig } from "@/lib/zaalt/config";
import { passOffer } from "@/lib/pass/offer";
import { contractTypeParam, type TypeQuery } from "@/lib/home/type-param";

export const dynamic = "force-dynamic";

export default async function GereeUploadPage({ searchParams }: { searchParams: TypeQuery }) {
  const d = getDeps();
  const [{ open }, offer] = await Promise.all([gereeOpen(d), passOffer()]);
  const type = contractTypeParam((await searchParams).type);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <InAppHint type={type} />
      <FormIntro
        title="Гэрээгээ шалгуулах"
        lead="Гарын үсэг зурахаас өмнө гэрээнийхээ хуудсуудыг зураг авч оруулаарай. AI гэрээг уншиж заалтуудыг олно. Юунд анхаарах, юуг яаж засуулахыг хуультай тулгасан тогтсон дүрмээр гаргана."
        price={`${tg(d.pricing.baseMnt)} (${tierLabels(d.pricing).large} бол ${tg(d.pricing.largeMnt)})`}
        time="Төлсний дараа ихэвчлэн хэдэн минут"
        get={gereeConfig().v2 ? "Тайлан, гэрээг засуулах санал" : "Тайлан"}
        wrong={[
          ...(clauseConfig().enabled ? [{ q: "Эхлээд туршиж үзэх үү?", href: "/zaalt", label: "Нэг заалтаа үнэгүй шалгуулах" }] : []),
          ...(draftConfig().enabled ? [{ q: "Бэлэн гэрээ байхгүй юу?", href: "/geree-bichuuleh", label: "Гэрээ бичүүлэх" }] : []),
          { q: "Гарын үсэг зурчихсан, асуудал гарсан уу?", href: "/margaan", label: "«Гэрээ хийсэн» хэсэг рүү" },
        ]}
        more="/services/geree"
      />
      {open && <PassHint offer={offer} />}
      {open ? (
        <div className="card p-5 sm:p-8">
          <UploadForm pricing={d.pricing} ask={gereeConfig().v2} initialType={type} inPass={offer.left > 0} />
        </div>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Түр хаалттай</h2>
          <p className="mt-2 text-[15px] leading-relaxed">Уучлаарай, гэрээ шалгагч түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
        </div>
      )}
      <SavedChecks />
    </div>
  );
}
