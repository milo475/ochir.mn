-- Багц: асуулт дээр нэмээд бичиг (гэрээ шалгах, бичүүлэх, гомдол). Нөхцөлийг захиалсан үеийнхээр мөрөнд нь хадгална
ALTER TABLE "ChatPass" ADD COLUMN "quota" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "ChatPass" ADD COLUMN "periods" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "ChatPass" ADD COLUMN "docs" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ChatPass" ADD COLUMN "docsUsed" INTEGER NOT NULL DEFAULT 0;
-- Өмнө нь зөвхөн чатын эрхээр авсан хүмүүсийн нөхцөл хэвээр
UPDATE "ChatPass" SET "quota" = 50 WHERE "plan" = 'week';
UPDATE "ChatPass" SET "periods" = 12 WHERE "plan" = 'year';

-- Багцаас эхлүүлсэн бичиг
ALTER TABLE "ContractCheck" ADD COLUMN "passId" TEXT;
ALTER TABLE "Complaint" ADD COLUMN "passId" TEXT;
ALTER TABLE "ContractDraft" ADD COLUMN "passId" TEXT;
