import type { Metadata } from "next";
import { MyDocs } from "@/components/minii/MyDocs";
import { draftConfig } from "@/lib/bichuuleh/config";

/** Хувийн хуудас: индекслэхгүй, referrer дамжуулахгүй. Жагсаалт зөвхөн хөтчид — серверт энэ хуудас хоосон. */
export const metadata: Metadata = {
  title: "Миний бичгүүд",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MyDocsPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Миний бичгүүд</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-text">
            Энэ төхөөрөмжөөс захиалсан {draftConfig().launched ? "гэрээ, гэрээний" : "гэрээний"} шалгалт, гомдлын бичгүүд тань энд байна. Бичгүүд 30 хоногийн дараа устдаг тул хэвлэж эсвэл PDF болгож
            аваарай.
          </p>
        </div>
        <MyDocs />
      </div>
    </div>
  );
}
