-- AlterTable: attendance_entries — "status" (PRESENT/HALF_DAY/ABSENT) yerine
-- 0 / 0,5 / 1 / 1,5 / 2 yevmiye çarpanını taşıyan ondalık "dayCount" geldi.
-- Mevcut kayıtlar kaybolmadan taşınır: PRESENT->1, HALF_DAY->0.5, ABSENT->0.
ALTER TABLE "attendance_entries" ADD COLUMN "dayCount" DOUBLE PRECISION;

UPDATE "attendance_entries"
SET "dayCount" = CASE "status"
  WHEN 'PRESENT' THEN 1
  WHEN 'HALF_DAY' THEN 0.5
  WHEN 'ABSENT' THEN 0
  ELSE NULL
END
WHERE "status" IS NOT NULL;

ALTER TABLE "attendance_entries" DROP COLUMN "status";

DROP TYPE "AttendanceStatus";
