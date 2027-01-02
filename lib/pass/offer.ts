import "server-only";
import { headers } from "next/headers";
import { currentAccount } from "@/lib/account/deps";
import { logged } from "@/lib/account/http";
import { passOpen } from "@/lib/pass/config";
import { docsLeft, hasPass } from "@/lib/pass/service";
import { passStore } from "@/lib/pass/store-deps";

/** Маягт, төлбөрийн хуудсанд: нэвтэрсэн хүний багцад хэдэн бичиг үлдсэн, багц зарж байгаа эсэх */
export interface PassOffer {
  left: number;
  onSale: boolean;
}

/** Алдаа гарвал багцгүй мэт ажиллана: ердийн төлбөр хэвээр */
export async function passOffer(): Promise<PassOffer> {
  const onSale = passOpen();
  try {
    const me = await currentAccount(await headers());
    return { left: me ? await docsLeft(passStore(), me.id, new Date()) : 0, onSale };
  } catch (e) {
    logged("pass", e);
    return { left: 0, onSale };
  }
}

/** Хүчинтэй багцтай эсэх: тэр хүнд «Багц авах» товч гаргахгүй. Нэвтрээгүй бол санд хүрэхгүй; алдаа гарвал багцгүй мэт */
export async function passHeld(): Promise<boolean> {
  try {
    const me = await currentAccount(await headers());
    return !!me && (await hasPass(passStore(), me.id, new Date()));
  } catch (e) {
    logged("pass", e);
    return false;
  }
}
