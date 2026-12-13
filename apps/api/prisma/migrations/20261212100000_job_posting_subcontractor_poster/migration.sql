-- AlterTable: job_postings artık COMPANY'nin yanında, kendi ekibi için personel/ekip
-- arayan bir SUBCONTRACTOR firma tarafından da açılabilir (companyId yerine
-- postingSubcontractorId dolu olur — tam olarak biri dolu olmalıdır, bkz. JobsService).
ALTER TABLE "job_postings"
  ALTER COLUMN "companyId" DROP NOT NULL,
  ADD COLUMN "postingSubcontractorId" TEXT;

-- CreateIndex
CREATE INDEX "job_postings_postingSubcontractorId_idx" ON "job_postings"("postingSubcontractorId");

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_postingSubcontractorId_fkey" FOREIGN KEY ("postingSubcontractorId") REFERENCES "subcontractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: conversations — ilanı açan taraf taşeron firmaysa companyId yerine bu dolu olur.
ALTER TABLE "conversations"
  ALTER COLUMN "companyId" DROP NOT NULL,
  ADD COLUMN "postingSubcontractorId" TEXT;

-- CreateIndex
CREATE INDEX "conversations_postingSubcontractorId_idx" ON "conversations"("postingSubcontractorId");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_postingSubcontractorId_fkey" FOREIGN KEY ("postingSubcontractorId") REFERENCES "subcontractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
