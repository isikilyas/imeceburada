-- CreateEnum
CREATE TYPE "PayUnit" AS ENUM ('DAILY', 'HOURLY');

-- AlterTable: attendance_workers — dailyWage artık her iki birimde de kullanılan genel "wageRate" oldu, payUnit eklendi.
ALTER TABLE "attendance_workers" RENAME COLUMN "dailyWage" TO "wageRate";
ALTER TABLE "attendance_workers" ADD COLUMN "payUnit" "PayUnit" NOT NULL DEFAULT 'DAILY';

-- AlterTable: attendance_entries — HOURLY kayıtlar için "hours" eklendi, "status" artık opsiyonel (sadece DAILY'de kullanılıyor).
ALTER TABLE "attendance_entries" ALTER COLUMN "status" DROP NOT NULL;
ALTER TABLE "attendance_entries" ADD COLUMN "hours" DOUBLE PRECISION;
