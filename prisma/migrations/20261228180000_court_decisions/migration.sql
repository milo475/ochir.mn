-- 2026-12-28: Шүүхийн шийдвэрийн сан. Зөвхөн шинэ хүснэгт — одоо байгаа өгөгдөлд хүрэхгүй.
CREATE TABLE "CourtDecision" (
    "id" INTEGER NOT NULL,
    "types" INTEGER[],
    "court" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "outcome" TEXT,
    "awardedMnt" BIGINT,
    "rejectedMnt" BIGINT,
    "laws" TEXT[],
    "tags" TEXT[],
    "appealed" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "failures" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourtDecision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CourtDecision_types_idx" ON "CourtDecision" USING GIN ("types");
CREATE INDEX "CourtDecision_readAt_failures_date_idx" ON "CourtDecision"("readAt", "failures", "date");

CREATE TABLE "CourtCrawl" (
    "type" INTEGER NOT NULL,
    "page" INTEGER NOT NULL DEFAULT 1,
    "filled" BOOLEAN NOT NULL DEFAULT false,
    "freshAt" TIMESTAMP(3),
    "total" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CourtCrawl_pkey" PRIMARY KEY ("type")
);
