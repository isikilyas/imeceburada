-- AlterTable: material_listings — tek photoUrl yerine en fazla 4 görsellik dizi.
ALTER TABLE "material_listings" ADD COLUMN "photoUrls" TEXT[] NOT NULL DEFAULT '{}';

UPDATE "material_listings" SET "photoUrls" = ARRAY["photoUrl"] WHERE "photoUrl" IS NOT NULL;

ALTER TABLE "material_listings" DROP COLUMN "photoUrl";

-- CreateTable: portfolio_items — firma/taşeron referans projeleri.
CREATE TABLE "portfolio_items" (
    "id" TEXT NOT NULL,
    "companyId" TEXT,
    "subcontractorId" TEXT,
    "title" TEXT NOT NULL,
    "photoUrls" TEXT[] NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "portfolio_items_companyId_idx" ON "portfolio_items"("companyId");

CREATE INDEX "portfolio_items_subcontractorId_idx" ON "portfolio_items"("subcontractorId");

ALTER TABLE "portfolio_items"
  ADD CONSTRAINT "portfolio_items_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "company_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "portfolio_items"
  ADD CONSTRAINT "portfolio_items_subcontractorId_fkey"
  FOREIGN KEY ("subcontractorId") REFERENCES "subcontractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
