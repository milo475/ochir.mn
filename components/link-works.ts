/** Хадгалсан линк ажиллаж байна уу. Зөвхөн 404 бол солигдсон; сүлжээ, серверийн алдаанд линкийг хүчинтэй гэж үзнэ */
export async function linkWorks(api: string): Promise<boolean> {
  try {
    return (await fetch(api, { cache: "no-store" })).status !== 404;
  } catch {
    return true;
  }
}
