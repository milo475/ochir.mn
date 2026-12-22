/** Гэрээ шалгах маягт: төлөхийн өмнө юу дутуу байгаа — идэвхгүй товчны хажууд, маягтын дарааллаар */
export function missingBeforePay(o: { type: boolean; pages: number; infoOk: boolean; termsOk: boolean }): string[] {
  return [...(o.type ? [] : ["гэрээний төрлөө сонгох"]), ...(o.pages > 0 ? [] : ["хуудсаа оруулах"]), ...(o.infoOk && o.termsOk ? [] : ["зөвшөөрлөө өгөх"])];
}
