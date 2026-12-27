import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";
import { AttendanceReminderService } from "./attendance-reminder.service";
import { RegisterDeviceTokenDto } from "./dto/register-device-token.dto";
import { UpdateAttendanceReminderSettingsDto } from "./dto/update-attendance-reminder-settings.dto";

/// Push bildirimleriyle ilgili uçlar — rol kısıtlaması yok, oturum açmış her
/// kullanıcı kendi cihaz token'ını kaydedebilir ve kendi hatırlatma ayarlarını
/// okuyup değiştirebilir.
@UseGuards(JwtAuthGuard)
@Controller("notifications")
export class NotificationsController {
  constructor(private attendanceReminderService: AttendanceReminderService) {}

  @Post("device-token")
  registerDeviceToken(@CurrentUser() user: RequestUser, @Body() dto: RegisterDeviceTokenDto) {
    return this.attendanceReminderService.registerDeviceToken(user.id, dto);
  }

  @Get("attendance-reminder-settings")
  getAttendanceReminderSettings(@CurrentUser() user: RequestUser) {
    return this.attendanceReminderService.getSettings(user.id);
  }

  @Patch("attendance-reminder-settings")
  updateAttendanceReminderSettings(
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateAttendanceReminderSettingsDto,
  ) {
    return this.attendanceReminderService.updateSettings(user.id, dto);
  }
}
