/**
 * «Энэ линкээ хадгалаарай» хайрцгийн линк. Линк зөвхөн хүний өөрийн хуулах санах ой, утасных нь хуваалцах цэс рүү
 * очно — хэмжилт, log-д бичихгүй.
 */

/** Хуудасны өөрийн линк — `?paid=1` мэт нэмэлт, `#`-гүй */
export const pageLink = (l: { origin: string; pathname: string }): string => `${l.origin}${l.pathname}`;

export interface ShareNavigator {
  share?: (data: { title: string; url: string }) => Promise<void>;
  clipboard?: { writeText: (s: string) => Promise<void> };
}

export type ShareResult = "shared" | "closed" | "copied" | "failed";

/** Хуваалцах цэсийг нээнэ. Хүн хаавал алдаа биш; цэс нээгдэхгүй бол линкийг хуулна */
export async function shareLink(nav: ShareNavigator, title: string, url: string): Promise<ShareResult> {
  try {
    if (!nav.share) throw new Error("no share");
    await nav.share({ title, url });
    return "shared";
  } catch (e) {
    // InvalidStateError — цэс аль хэдийн нээлттэй (давхар дарсан)
    const name = (e as { name?: string } | null)?.name;
    if (name === "AbortError" || name === "InvalidStateError") return "closed";
  }
  try {
    if (!nav.clipboard) return "failed";
    await nav.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
