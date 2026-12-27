import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../prisma/prisma.service";
import { NotificationsService } from "./notifications.service";
import { RegisterDeviceTokenDto } from "./dto/register-device-token.dto";
import { UpdateAttendanceReminderSettingsDto } from "./dto/update-attendance-reminder-settings.dto";

/// Kullanıcıların seçebileceği tek geçerli saat/dakika kombinasyonları — 17:00
/// ile 18:00 arası, 30 dakikalık adımlarla.
const VALID_REMINDER_TIMES: ReadonlyArray<{ hour: number; minute: number }> = [
  { hour: 17, minute: 0 },
  { hour: 17, minute: 30 },
  { hour: 18, minute: 0 },
];

/// Europe/Istanbul yerel saatine göre şu anki saat/dakika ve "YYYY-MM-DD" tarih
/// anahtarını döner — sunucunun kendi saat dilimi ne olursa olsun doğru çalışır.
function istanbulNow(): { hour: number; minute: number; dateKey: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    dateKey: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

@Injectable()
export class AttendanceReminderService {
  private readonly logger = new Logger(AttendanceReminderService.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async registerDeviceToken(userId: string, dto: RegisterDeviceTokenDto) {
    await this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { token: dto.token, platform: dto.platform, userId },
      update: { userId, platform: dto.platform },
    });
    return { ok: true };
  }

  async getSettings(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { attendanceReminderEnabled: true, attendanceReminderHour: true, attendanceReminderMinute: true },
    });
    return {
      enabled: user.attendanceReminderEnabled,
      hour: user.attendanceReminderHour,
      minute: user.attendanceReminderMinute,
    };
  }

  async updateSettings(userId: string, dto: UpdateAttendanceReminderSettingsDto) {
    let nextHour = dto.hour;
    let nextMinute = dto.minute;
    if (nextHour !== undefined || nextMinute !== undefined) {
      const current = await this.getSettings(userId);
      nextHour = nextHour ?? current.hour;
      nextMinute = nextMinute ?? current.minute;
      const isValid = VALID_REMINDER_TIMES.some((t) => t.hour === nextHour && t.minute === nextMinute);
      if (!isValid) throw new BadRequestException("Hatırlatma saati 17:00, 17:30 veya 18:00 olmalı");
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.enabled !== undefined && { attendanceReminderEnabled: dto.enabled }),
        ...(nextHour !== undefined && { attendanceReminderHour: nextHour }),
        ...(nextMinute !== undefined && { attendanceReminderMinute: nextMinute }),
      },
      select: { attendanceReminderEnabled: true, attendanceReminderHour: true, attendanceReminderMinute: true },
    });
    return {
      enabled: updated.attendanceReminderEnabled,
      hour: updated.attendanceReminderHour,
      minute: updated.attendanceReminderMinute,
    };
  }

  /// Her dakika çalışır (Nest'in @Cron'u sunucunun yerel saatini kullanır, bu
  /// yüzden saat karşılaştırması burada ayrıca Europe/Istanbul'a çevrilir) —
  /// o anki saat/dakikayla eşleşen hatırlatma ayarına sahip, bugün için henüz
  /// puantaj girmemiş kullanıcılara push bildirimi gönderir.
  @Cron(CronExpression.EVERY_MINUTE)
  async sendDueReminders(): Promise<void> {
    const { hour, minute, dateKey } = istanbulNow();
    const todayStart = new Date(`${dateKey}T00:00:00.000Z`);

    const candidates = await this.prisma.user.findMany({
      where: {
        attendanceReminderEnabled: true,
        attendanceReminderHour: hour,
        attendanceReminderMinute: minute,
        deviceTokens: { some: {} },
        constructionSites: { some: { isArchived: false, workers: { some: { isArchived: false } } } },
      },
      select: {
        id: true,
        lastAttendanceReminderSentAt: true,
        deviceTokens: { select: { token: true } },
        constructionSites: {
          where: { isArchived: false },
          select: { workers: { where: { isArchived: false }, select: { id: true } } },
        },
      },
    });

    for (const user of candidates) {
      if (user.lastAttendanceReminderSentAt && user.lastAttendanceReminderSentAt >= todayStart) continue;

      const workerIds = user.constructionSites.flatMap((site) => site.workers.map((w) => w.id));
      if (workerIds.length === 0) continue;

      const loggedToday = await this.prisma.attendanceEntry.findFirst({
        where: { workerId: { in: workerIds }, date: todayStart },
        select: { id: true },
      });
      if (loggedToday) continue;

      const invalidTokens = await this.notifications.sendToTokens(
        user.deviceTokens.map((d) => d.token),
        {
          title: "Yevmiye Hatırlatması",
          body: "Bugün yevmiyeni yazmayı unutma!",
          data: { type: "attendance_reminder" },
        },
      );
      if (invalidTokens.length > 0) {
        await this.prisma.deviceToken.deleteMany({ where: { token: { in: invalidTokens } } });
      }
      await this.prisma.user.update({ where: { id: user.id }, data: { lastAttendanceReminderSentAt: new Date() } });
      this.logger.log(`Yevmiye hatırlatması gönderildi: user=${user.id}`);
    }
  }
}
