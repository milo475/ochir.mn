import Link from "next/link";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { MessengerIcon } from "./SocialIcons";

/**
 * Линкээ алдсан хүнд: захиалгын дугаар, утас, Messenger, «Миний бичгүүд». Дугаар мэдсэн хүн бүр энд орж болох тул
 * бичиг, нууц линк, хувийн мэдээлэл энд хэзээ ч гарахгүй. `orderNo` null — дугаар нь мэдэгдэхгүй.
 */
export function LostLink({ orderNo = null, paid = true }: { orderNo?: string | null; paid?: boolean }) {
  return (
    <section className="card space-y-4 p-5 sm:p-6" aria-label="Линк олдохгүй бол">
      {orderNo && (
        <>
          <p className="text-[15px] leading-relaxed text-ink">
            {paid ? "Төлбөр тань орсон, санаа зоволтгүй. Харин бичгийн тань линк энэ хөтөч дээр алга байна." : "Бичгийн тань линк энэ хөтөч дээр алга байна."}{" "}
            Анх захиалсан утас, хөтөч дээрээ «Миний бичгүүд»-ийг нээвэл бичиг тань гарч ирнэ.
          </p>
          <p className="rounded-lg border border-line bg-bg px-4 py-3 text-[15px]">
            Захиалгын дугаар
            <b className="block select-all text-2xl font-bold tracking-wide text-ink">{orderNo}</b>
          </p>
        </>
      )}
      <p className="text-[15px] leading-relaxed">
        {orderNo
          ? "Олдохгүй бол бидэнд энэ дугаараа хэлээрэй. Төлбөрийн баримтыг тань хараад шинэ линк гаргаж өгье."
          : "Төлбөрөө төлсөн бол төлсөн цаг, дүнгээ бидэнд хэлээрэй. Төлбөрийн баримтаар тань захиалгыг тань олоод шинэ линк гаргаж өгье."}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a href={phoneHref} className="btn-primary">
          Залгах: {phone}
        </a>
        <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
          <MessengerIcon className="h-[18px] w-[18px]" />
          Messenger-ээр бичих
        </a>
        <Link href="/minii-bichig" className="btn-ghost">
          Миний бичгүүд
        </Link>
      </div>
    </section>
  );
}

/** Нууц линк нээгдсэнгүй (404): солигдсон, буруу хуулагдсан. Аль нь болохыг хэлэхгүй */
export function LinkNotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">Уучлаарай, энэ линк нээгдсэнгүй</h1>
      <p className="text-[15px] leading-relaxed">
        Танд шинэ линк өгсөн бол хуучин нь хаагдсан байгаа. Шинэ линкээрээ ороорой. Линк дутуу хуулагдсан ч байж магадгүй.
      </p>
      <LostLink />
    </div>
  );
}
