-- 2026-12-28: Гэрээ бичүүлэх. Зөвхөн шинэ хүснэгт — одоо байгаа өгөгдөлд хүрэхгүй.
CREATE TABLE "ContractDraft" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priceMnt" INTEGER NOT NULL,
    "input" JSONB,
    "pendingInput" JSONB,
    "result" JSONB,
    "wirePaymentId" TEXT,
    "wireCheckedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "revisionUsed" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "aiFailures" INTEGER NOT NULL DEFAULT 0,
    "resubmits" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "message" TEXT,
    "error" TEXT,
    "test" BOOLEAN NOT NULL DEFAULT false,
    "usage" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "doneAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),

    CONSTRAINT "ContractDraft_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ContractDraft_tokenHash_key" ON "ContractDraft"("tokenHash");
CREATE UNIQUE INDEX "ContractDraft_wirePaymentId_key" ON "ContractDraft"("wirePaymentId");
CREATE INDEX "ContractDraft_status_createdAt_idx" ON "ContractDraft"("status", "createdAt");
CREATE INDEX "ContractDraft_paidAt_idx" ON "ContractDraft"("paidAt");
