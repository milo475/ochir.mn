-- Хуульчаар хянуулах захиалга
CREATE TABLE "LawyerReview" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priceMnt" INTEGER NOT NULL,
    "question" TEXT,
    "phone" TEXT,
    "answer" TEXT,
    "wirePaymentId" TEXT,
    "wireCheckedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3),
    "remindedAt" TIMESTAMP(3),
    "answeredAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),
    "error" TEXT,
    "orderedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LawyerReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LawyerReview_wirePaymentId_key" ON "LawyerReview"("wirePaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "LawyerReview_kind_refId_key" ON "LawyerReview"("kind", "refId");

-- CreateIndex
CREATE INDEX "LawyerReview_status_createdAt_idx" ON "LawyerReview"("status", "createdAt");

-- CreateIndex
CREATE INDEX "LawyerReview_paidAt_idx" ON "LawyerReview"("paidAt");
