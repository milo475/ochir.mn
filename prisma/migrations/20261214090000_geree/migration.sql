-- CreateTable
CREATE TABLE "ContractCheck" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "pageCount" INTEGER NOT NULL,
    "priceMnt" INTEGER NOT NULL,
    "wirePaymentId" TEXT,
    "wireCheckedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "reuploadUsed" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "transcript" JSONB,
    "report" JSONB,
    "message" TEXT,
    "error" TEXT,
    "test" BOOLEAN NOT NULL DEFAULT false,
    "usage" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "doneAt" TIMESTAMP(3),

    CONSTRAINT "ContractCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContractFile" (
    "id" TEXT NOT NULL,
    "checkId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "size" INTEGER NOT NULL,

    CONSTRAINT "ContractFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LawSource" (
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "syncedAt" TIMESTAMP(3),
    "articleCount" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "errorAt" TIMESTAMP(3),

    CONSTRAINT "LawSource_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "LawArticle" (
    "id" TEXT NOT NULL,
    "lawCode" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "paragraphs" JSONB NOT NULL,
    "text" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LawArticle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContractCheck_tokenHash_key" ON "ContractCheck"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "ContractCheck_wirePaymentId_key" ON "ContractCheck"("wirePaymentId");

-- CreateIndex
CREATE INDEX "ContractCheck_status_createdAt_idx" ON "ContractCheck"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContractFile_checkId_index_key" ON "ContractFile"("checkId", "index");

-- CreateIndex
CREATE INDEX "LawArticle_lawCode_idx" ON "LawArticle"("lawCode");

-- AddForeignKey
ALTER TABLE "ContractFile" ADD CONSTRAINT "ContractFile_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "ContractCheck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
