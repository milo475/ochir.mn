/**
 * Монгол дэс тооны нөхцөл: сүүлчийн үгийн эгшгээс хамаарна —
 * нэг, дөрөв, ес, дөч, ер → «дүгээр»; бусад → «дугаар» (legalinfo.mn-ийн бичиглэлтэй ижил).
 */
function suffix(num: string): string {
  const digits = (num.match(/\d+/g) ?? []).pop() ?? "";
  for (let i = digits.length - 1, place = 0; i >= 0; i--, place++) {
    const d = digits[i]!;
    if (d === "0") continue;
    if (place === 0) return d === "1" || d === "4" || d === "9" ? "дүгээр" : "дугаар";
    if (place === 1) return d === "4" || d === "9" ? "дүгээр" : "дугаар";
    return "дугаар"; // зуу, мянга
  }
  return "дугаар";
}

export function articleLabel(num: string): string {
  return `${num} ${suffix(num)} зүйл`;
}
