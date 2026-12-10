-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'HALF_DAY', 'ABSENT');

-- CreateTable: construction_sites — kullanıcının (COMPANY/SUBCONTRACTOR) kendi Puantaj Defteri'nde tuttuğu şantiye.
CREATE TABLE "construction_sites" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "district" TEXT,
    "address" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "construction_sites_pkey" PRIMARY KEY ("id")
);

-- CreateTable: attendance_workers — bir şantiyede puantajı tutulan kişi veya ekip/kalem.
CREATE TABLE "attendance_workers" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "tradeCategory" TEXT,
    "dailyWage" INTEGER,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_workers_pkey" PRIMARY KEY ("id")
);

-- CreateTable: attendance_entries — bir çalışan/ekip için tek bir güne ait puantaj işareti.
CREATE TABLE "attendance_entries" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable: attendance_advances — bir çalışana/ekibe verilen avans.
CREATE TABLE "attendance_advances" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_advances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "construction_sites_ownerId_isArchived_idx" ON "construction_sites"("ownerId", "isArchived");

-- CreateIndex
CREATE INDEX "attendance_workers_siteId_isArchived_idx" ON "attendance_workers"("siteId", "isArchived");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_entries_workerId_date_key" ON "attendance_entries"("workerId", "date");

-- CreateIndex
CREATE INDEX "attendance_entries_workerId_date_idx" ON "attendance_entries"("workerId", "date");

-- CreateIndex
CREATE INDEX "attendance_advances_workerId_date_idx" ON "attendance_advances"("workerId", "date");

-- AddForeignKey
ALTER TABLE "construction_sites" ADD CONSTRAINT "construction_sites_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_workers" ADD CONSTRAINT "attendance_workers_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "construction_sites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_entries" ADD CONSTRAINT "attendance_entries_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "attendance_workers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_advances" ADD CONSTRAINT "attendance_advances_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "attendance_workers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
