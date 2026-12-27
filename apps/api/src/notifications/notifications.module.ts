import { Module } from "@nestjs/common";
import { NotificationsController } from "./notifications.controller";
import { NotificationsService } from "./notifications.service";
import { AttendanceReminderService } from "./attendance-reminder.service";

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, AttendanceReminderService],
})
export class NotificationsModule {}
