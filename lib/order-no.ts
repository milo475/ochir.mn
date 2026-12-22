import { createHash } from "node:crypto";

/** Утсаар хэлэхэд андуурагдах 0/O, 1/I/L, U-г оруулаагүй */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * Захиалгын дугаар «OS-7K3F9Q»: хэрэглэгчийн хуудас, админ, Telegram-д ижил. id-аас тооцно (DB-д хадгалахгүй),
 * буцаагаад id-г гаргах боломжгүй.
 */
export function orderNo(id: string): string {
  const h = createHash("sha256").update(`order:${id}`).digest();
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[h.readUInt32BE(i * 4) % ALPHABET.length];
  return `OS-${s}`;
}
