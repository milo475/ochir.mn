-- AI чатын эрх (7 хоног, сар, жил). Зөвхөн шинэ хүснэгт нэмнэ
-- CreateTable
CREATE TABLE "ChatPass" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "plan" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priceMnt" INTEGER NOT NULL,
    "wirePaymentId" TEXT,
    "wireCheckedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "period" INTEGER NOT NULL DEFAULT 0,
    "used" INTEGER NOT NULL DEFAULT 0,
    "usedTotal" INTEGER NOT NULL DEFAULT 0,
    "refundedAt" TIMESTAMP(3),
    "error" TEXT,
    "orderedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatPass_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChatPass_wirePaymentId_key" ON "ChatPass"("wirePaymentId");

-- CreateIndex
CREATE INDEX "ChatPass_accountId_endsAt_idx" ON "ChatPass"("accountId", "endsAt");

-- CreateIndex
CREATE INDEX "ChatPass_status_orderedAt_idx" ON "ChatPass"("status", "orderedAt");

-- CreateIndex
CREATE INDEX "ChatPass_paidAt_idx" ON "ChatPass"("paidAt");

-- AddForeignKey
ALTER TABLE "ChatPass" ADD CONSTRAINT "ChatPass_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

