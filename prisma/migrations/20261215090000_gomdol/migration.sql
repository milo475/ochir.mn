-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priceMnt" INTEGER NOT NULL,
    "input" JSONB,
    "wirePaymentId" TEXT,
    "wireCheckedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "revisionUsed" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "result" JSONB,
    "message" TEXT,
    "error" TEXT,
    "test" BOOLEAN NOT NULL DEFAULT false,
    "usage" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "doneAt" TIMESTAMP(3),

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Complaint_tokenHash_key" ON "Complaint"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Complaint_wirePaymentId_key" ON "Complaint"("wirePaymentId");

-- CreateIndex
CREATE INDEX "Complaint_status_createdAt_idx" ON "Complaint"("status", "createdAt");
