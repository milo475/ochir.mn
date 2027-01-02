import type { Prisma, PrismaClient } from "@prisma/client";
import type { LawArticleData, LawParagraph, LibraryCode } from "@/lib/geree/types";
import { laterDay } from "@/lib/laws/rules";
import { charsOf, titleOf, type LawsStore } from "@/lib/laws/store";

const toArticle = (r: { id: string; lawCode: string; number: string; title: string; paragraphs: unknown; text: string; sourceUrl: string }): LawArticleData => ({
  id: r.id,
  lawCode: r.lawCode as LibraryCode,
  number: r.number,
  title: r.title,
  paragraphs: r.paragraphs as LawParagraph[],
  text: r.text,
  sourceUrl: r.sourceUrl,
});

export function prismaLawsStore(client: () => Promise<PrismaClient>): LawsStore {
  return {
    searchesCore: true,
    async search(words, limit) {
      if (!words.length) return [];
      const has = (w: string) => ({ OR: [{ text: { contains: w, mode: "insensitive" as const } }, { title: { contains: w, mode: "insensitive" as const } }] });
      return (await (await client()).lawArticle.findMany({ where: { AND: words.map(has) }, take: limit })).map(toArticle);
    },
    all: async () => (await client()).law.findMany({ orderBy: { id: "asc" } }),
    async saveList(laws, now) {
      const db = await client();
      const known = new Map((await db.law.findMany({ select: { id: true, effectiveAt: true } })).map((r) => [r.id, r]));
      const fresh = laws.filter((l) => !known.has(l.id));
      const data = (l: (typeof laws)[number]) => ({
        title: l.title,
        enactedAt: l.enactedAt,
        effectiveAt: laterDay(l.effectiveAt, known.get(l.id)?.effectiveAt),
        startsElsewhere: l.startsElsewhere,
        listed: true,
        seenAt: now,
      });
      await db.$transaction(
        [
          db.law.updateMany({ where: { id: { notIn: laws.map((l) => l.id) } }, data: { listed: false } }),
          db.law.createMany({ data: fresh.map((l) => ({ id: l.id, ...data(l) })), skipDuplicates: true }),
          ...laws.filter((l) => known.has(l.id)).map((l) => db.law.update({ where: { id: l.id }, data: data(l) })),
        ],
      );
      return fresh;
    },
    async saveLaw(id, list, effectiveAt, now) {
      const db = await client();
      await db.$transaction([
        db.lawArticle.deleteMany({ where: { lawCode: `L${id}` } }),
        db.lawArticle.createMany({
          data: list.map((a) => ({
            id: a.id,
            lawCode: a.lawCode,
            number: a.number,
            title: a.title,
            paragraphs: a.paragraphs as unknown as Prisma.InputJsonValue,
            text: a.text,
            sourceUrl: a.sourceUrl,
            fetchedAt: now,
          })),
        }),
        db.law.update({ where: { id }, data: { effectiveAt, syncedAt: now, articleCount: list.length, chars: charsOf(list), error: null, errorAt: null } }),
      ]);
    },
    async saveError(id, error, now) {
      await (await client()).law.updateMany({ where: { id }, data: { error, errorAt: now } });
    },
    async titles(codes) {
      if (!codes.length) return [];
      const db = await client();
      const rows = await db.lawArticle.findMany({ where: { lawCode: { in: codes } }, select: { id: true, lawCode: true, title: true } });
      const bare = rows.filter((r) => !r.title).map((r) => r.id);
      const texts = new Map(bare.length ? (await db.lawArticle.findMany({ where: { id: { in: bare } }, select: { id: true, text: true } })).map((r) => [r.id, r.text]) : []);
      return rows.map((r) => ({ id: r.id, lawCode: r.lawCode as LibraryCode, title: titleOf({ title: r.title, text: texts.get(r.id) ?? "" }) }));
    },
    async articles(ids) {
      if (!ids.length) return [];
      const byId = new Map((await (await client()).lawArticle.findMany({ where: { id: { in: ids } } })).map((r) => [r.id, r]));
      return ids.flatMap((id): LawArticleData[] => {
        const r = byId.get(id);
        return r ? [toArticle(r)] : [];
      });
    },
  };
}
