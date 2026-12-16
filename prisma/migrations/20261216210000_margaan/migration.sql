-- «Гэрээ хийсэн» хаалга (2026-12-16): гомдолд гэрээний файл, уншилт

-- AlterTable
ALTER TABLE "Complaint" ADD COLUMN "door" TEXT NOT NULL DEFAULT 'none',
ADD COLUMN "pageCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "reuploadUsed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "transcript" JSONB;

-- CreateTable
CREATE TABLE "ComplaintFile" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "size" INTEGER NOT NULL,

    CONSTRAINT "ComplaintFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ComplaintFile_complaintId_index_key" ON "ComplaintFile"("complaintId", "index");

-- AddForeignKey
ALTER TABLE "ComplaintFile" ADD CONSTRAINT "ComplaintFile_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
