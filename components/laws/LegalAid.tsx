import type { VerifiedLawRef } from "@/lib/geree/types";
import { LEGAL_AID_LAWS } from "@/lib/guide/steps";
import { Law } from "./Law";

/** Улсаас үзүүлдэг үнэ төлбөргүй хууль зүйн туслалцаа: хуульд заасныг л хэлнэ. Эх бичвэр нь байхгүй, эсвэл өөрчлөгдсөн бол харуулахгүй (дуудагч `laws`-ыг хоосон өгнө) */

export function LegalAid({ laws }: { laws: Record<string, VerifiedLawRef> }) {
  if (!LEGAL_AID_LAWS.every((r) => laws[r])) return null;
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-bold">Улсын үнэ төлбөргүй хууль зүйн туслалцаа</h2>
      <div className="mt-3 space-y-2 text-[15px] leading-relaxed">
        <p>Хуульд зааснаар хууль зүйн асуудлаар зөвлөгөө, мэдээллийг хүний төлбөрийн чадвараас үл хамааран үнэ төлбөргүй өгч болно. Өргөдөл, гомдол, нэхэмжлэл зэрэг баримт бичгийн эхийг төлбөрийн чадваргүй хүнд үнэ төлбөргүй боловсруулж өгч болно.</p>
        <p>Энэ туслалцааг Хууль зүйн туслалцааны төв үзүүлдэг. Хаана, хэрхэн хандахыг төвийн албан ёсны сайтаас үзээрэй.</p>
        <a href="https://lac.gov.mn" target="_blank" rel="noopener noreferrer" className="link inline-block">
          lac.gov.mn
        </a>
        {LEGAL_AID_LAWS.map((r) => (
          <Law key={r} law={laws[r]!} cite={r} />
        ))}
      </div>
    </section>
  );
}
