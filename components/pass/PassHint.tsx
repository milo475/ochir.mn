import Link from "next/link";
import { tg } from "@/data/prices";
import type { PassOffer } from "@/lib/pass/offer";
import { PLANS } from "@/lib/pass/plans";

/** Маягтын дээр: багцтай хүнд үлдэгдэл, бусдад багцыг нэг мөрөөр */
export function PassHint({ offer }: { offer: PassOffer }) {
  if (offer.left > 0)
    return (
      <p className="rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink" role="status">
        Таны багцад <b className="font-semibold">{offer.left} бичиг</b> үлдсэн. Маягтаа бөглөсний дараа «Багцаасаа ашиглах» товч гарна, төлбөр төлөхгүй.
      </p>
    );
  if (!offer.onSale) return null;
  return (
    <p className="text-[14px] leading-relaxed text-text">
      Хэд хэдэн бичиг, олон хуулийн асуулттай бол багц авч болно: {tg(PLANS.week.priceMnt)}-өөс.{" "}
      <Link href="/#bagts" className="link">
        Багц үзэх
      </Link>
    </p>
  );
}
