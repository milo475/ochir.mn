/** «5 000 000», «450,000 төгрөг», «5000₮» → тоо; мөнгөн дүн биш бол null (маягт, нүүрний тооцоолуур хоёуланд) */
export function parseMoney(s: string): number | null {
  const t = s
    .replace(/төгрөг|төг|₮|mnt/giu, "")
    .replace(/\s/g, "")
    .trim();
  if (/^\d+$/.test(t)) return Number(t);
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ""));
  return null;
}
