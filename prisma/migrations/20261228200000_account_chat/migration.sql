-- Google-ээр нэвтрэх бүртгэл (заавал биш), бүртгэлд хадгалсан бичиг, AI чат. Зөвхөн нэмнэ: хуучин мөрүүд accountId=NULL
-- AlterTable
ALTER TABLE "ContractCheck" ADD COLUMN     "accountId" TEXT;

-- AlterTable
ALTER TABLE "Complaint" ADD COLUMN     "accountId" TEXT;

-- AlterTable
ALTER TABLE "ContractDraft" ADD COLUMN     "accountId" TEXT;

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "googleSub" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountSession" (
    "tokenHash" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountSession_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "DocKey" (
    "tokenHash" TEXT NOT NULL,
    "sessionHash" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocKey_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "ChatThread" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatTurn" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatTurn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_googleSub_key" ON "Account"("googleSub");

-- CreateIndex
CREATE INDEX "AccountSession_accountId_idx" ON "AccountSession"("accountId");

-- CreateIndex
CREATE INDEX "AccountSession_expiresAt_idx" ON "AccountSession"("expiresAt");

-- CreateIndex
CREATE INDEX "DocKey_sessionHash_idx" ON "DocKey"("sessionHash");

-- CreateIndex
CREATE INDEX "DocKey_kind_refId_idx" ON "DocKey"("kind", "refId");

-- CreateIndex
CREATE INDEX "ChatThread_accountId_updatedAt_idx" ON "ChatThread"("accountId", "updatedAt");

-- CreateIndex
CREATE INDEX "ChatTurn_threadId_createdAt_idx" ON "ChatTurn"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "ContractCheck_accountId_idx" ON "ContractCheck"("accountId");

-- CreateIndex
CREATE INDEX "Complaint_accountId_idx" ON "Complaint"("accountId");

-- CreateIndex
CREATE INDEX "ContractDraft_accountId_idx" ON "ContractDraft"("accountId");

-- AddForeignKey
ALTER TABLE "AccountSession" ADD CONSTRAINT "AccountSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocKey" ADD CONSTRAINT "DocKey_sessionHash_fkey" FOREIGN KEY ("sessionHash") REFERENCES "AccountSession"("tokenHash") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatThread" ADD CONSTRAINT "ChatThread_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatTurn" ADD CONSTRAINT "ChatTurn_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "ChatThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

