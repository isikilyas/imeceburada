-- CreateTable: candidate_resumes — adayların opsiyonel PDF özgeçmişi (User'a bağlı, profil tablosuna değil).
CREATE TABLE "candidate_resumes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storedFilename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "candidate_resumes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "candidate_resumes_userId_key" ON "candidate_resumes"("userId");

ALTER TABLE "candidate_resumes"
  ADD CONSTRAINT "candidate_resumes_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
