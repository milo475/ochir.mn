-- Хэмжилт: өдрийн нийлбэр тоо (хэн болохыг хадгалахгүй)
CREATE TABLE "DailyStat" (
    "day" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DailyStat_pkey" PRIMARY KEY ("day","key")
);
