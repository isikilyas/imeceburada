-- CreateEnum
CREATE TYPE "CompanyAccountType" AS ENUM ('INDIVIDUAL', 'COMPANY');

-- AlterTable
ALTER TABLE "company_profiles"
  ADD COLUMN "accountType" "CompanyAccountType" NOT NULL DEFAULT 'COMPANY';
