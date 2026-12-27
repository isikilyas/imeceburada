-- AlterTable: users — Puantaj günlük hatırlatma bildirimi ayarları.
ALTER TABLE "users" ADD COLUMN "attendanceReminderEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "attendanceReminderHour" INTEGER NOT NULL DEFAULT 18,
ADD COLUMN "attendanceReminderMinute" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastAttendanceReminderSentAt" TIMESTAMP(3);

-- CreateTable: device_tokens — push bildirimi göndermek için kaydedilen FCM cihaz token'ları.
CREATE TABLE "device_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_tokens_token_key" ON "device_tokens"("token");

-- CreateIndex
CREATE INDEX "device_tokens_userId_idx" ON "device_tokens"("userId");

-- AddForeignKey
ALTER TABLE "device_tokens" ADD CONSTRAINT "device_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
