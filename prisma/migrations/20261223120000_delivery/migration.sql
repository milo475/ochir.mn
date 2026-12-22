-- 2026-12-23: төлсөн хүн бичгээ заавал авна; буцаалт зөвхөн бичиг гараагүй захиалгад.
-- Зөвхөн багана нэмнэ — хуучин хувилбарын сервер зэрэг ажиллахад саадгүй.
ALTER TABLE "ContractCheck"
  ADD COLUMN "aiFailures" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "resubmits" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "deliveredAt" TIMESTAMP(3),
  ADD COLUMN "refundedAt" TIMESTAMP(3);

ALTER TABLE "Complaint"
  ADD COLUMN "aiFailures" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "resubmits" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "deliveredAt" TIMESTAMP(3),
  ADD COLUMN "refundedAt" TIMESTAMP(3),
  ADD COLUMN "pendingInput" JSONB;

-- Өмнө нь гарсан бичгүүд. Устгасан мөрөнд бичиг гарсан эсэх нь шууд бичигдээгүй: дууссан огноотой, алдаагүйг гарсан гэж үзнэ.
UPDATE "ContractCheck" SET "deliveredAt" = "doneAt"
  WHERE "status" = 'DONE' OR ("status" = 'DELETED' AND "doneAt" IS NOT NULL AND "error" IS NULL);
UPDATE "Complaint" SET "deliveredAt" = "doneAt"
  WHERE "status" = 'DONE' OR ("status" = 'DELETED' AND "doneAt" IS NOT NULL AND "error" IS NULL);

UPDATE "ContractCheck" SET "resubmits" = 1 WHERE "reuploadUsed";
UPDATE "Complaint" SET "resubmits" = (CASE WHEN "reuploadUsed" THEN 1 ELSE 0 END) + (CASE WHEN "revisionUsed" THEN 1 ELSE 0 END);

CREATE INDEX "ContractCheck_paidAt_idx" ON "ContractCheck"("paidAt");
CREATE INDEX "Complaint_paidAt_idx" ON "Complaint"("paidAt");
