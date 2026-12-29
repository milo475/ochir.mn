-- Монголын бүх хүчинтэй хуулийн жагсаалт (legalinfo.mn); зүйлүүд нь LawArticle-д
CREATE TABLE "Law" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "enactedAt" TEXT NOT NULL,
    "effectiveAt" TEXT,
    "startsElsewhere" BOOLEAN NOT NULL DEFAULT false,
    "listed" BOOLEAN NOT NULL DEFAULT true,
    "seenAt" TIMESTAMP(3) NOT NULL,
    "syncedAt" TIMESTAMP(3),
    "articleCount" INTEGER NOT NULL DEFAULT 0,
    "chars" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "errorAt" TIMESTAMP(3),

    CONSTRAINT "Law_pkey" PRIMARY KEY ("id")
);
