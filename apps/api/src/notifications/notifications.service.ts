import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as admin from "firebase-admin";

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Firebase Cloud Messaging (FCM) üzerinden push bildirimi gönderen ince bir
 * sarmalayıcı. `FIREBASE_SERVICE_ACCOUNT_JSON` ortam değişkeni tanımlı değilse
 * (örn. yerel geliştirmede ya da Firebase projesi henüz kurulmadan önce)
 * sessizce no-op kalır — sadece uyarı loglar, hata fırlatmaz.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private app: admin.app.App | null = null;

  constructor(private config: ConfigService) {
    const raw = this.config.get<string>("FIREBASE_SERVICE_ACCOUNT_JSON");
    if (!raw) {
      this.logger.warn(
        "FIREBASE_SERVICE_ACCOUNT_JSON tanımlı değil — push bildirimleri gönderilmeyecek.",
      );
      return;
    }
    try {
      const credentials = JSON.parse(raw);
      this.app = admin.initializeApp({ credential: admin.credential.cert(credentials) });
    } catch (err) {
      this.logger.error("FIREBASE_SERVICE_ACCOUNT_JSON ayrıştırılamadı, push bildirimleri devre dışı.", err as Error);
    }
  }

  /**
   * Verilen token'lara bildirim gönderir. Dönüş değeri, FCM'in "geçersiz/kayıtlı
   * değil" dediği token'lardır — çağıran bunları veritabanından silmelidir.
   */
  async sendToTokens(tokens: string[], notification: PushNotificationPayload): Promise<string[]> {
    if (!this.app || tokens.length === 0) return [];

    const response = await admin.messaging(this.app).sendEachForMulticast({
      tokens,
      notification: { title: notification.title, body: notification.body },
      data: notification.data,
    });

    const invalidTokens: string[] = [];
    response.responses.forEach((result, index) => {
      if (result.success) return;
      const code = result.error?.code;
      if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
        invalidTokens.push(tokens[index]);
      } else {
        this.logger.warn(`FCM gönderimi başarısız (${tokens[index]}): ${code ?? result.error?.message}`);
      }
    });
    return invalidTokens;
  }
}
