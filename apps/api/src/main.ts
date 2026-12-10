import "./instrument";
import "reflect-metadata";
import { join } from "path";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { BadRequestException, ValidationError, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import type { Request, Response, NextFunction } from "express";
import { AppModule } from "./app.module";
import { translateValidationMessage } from "./common/validation-messages";

// class-validator hata ağacını (iç içe DTO'lar için children dahil) düz bir
// İngilizce mesaj listesine indirir; main.ts'teki exceptionFactory bunları
// Türkçeye çevirir.
function flattenValidationErrors(errors: ValidationError[]): string[] {
  const messages: string[] = [];
  for (const error of errors) {
    if (error.constraints) {
      messages.push(...Object.values(error.constraints));
    }
    if (error.children?.length) {
      messages.push(...flattenValidationErrors(error.children));
    }
  }
  return messages;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  app.use(
    helmet({
      // API-only backend, no HTML views — CSP has nothing to protect here
      // and would otherwise apply to the static /uploads image responses too.
      contentSecurityPolicy: false,
      // The web app runs on a different origin and loads listing/profile
      // photos directly from /uploads via <img>; helmet's default
      // same-origin policy would block that cross-origin image load.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  // Özgeçmişler Railway'in tek-volume kısıtı nedeniyle uploads/resumes altında
  // tutuluyor (bkz. resume-upload.util.ts) ama HERKESE AÇIK değil — aşağıdaki
  // useStaticAssets'ten ÖNCE bu alt yolu açıkça engelliyoruz, dosyalara sadece
  // ownership kontrollü GET /applications/:id/resume üzerinden erişilebilir.
  app.use("/uploads/resumes", (_req: Request, res: Response) => {
    res.status(404).end();
  });

  app.useStaticAssets(join(process.cwd(), "uploads"), { prefix: "/uploads" });

  // Tüm /api yanıtları kullanıcıya özel olabilir (JWT ile yetkilendirilmiş); tarayıcının
  // paylaşılan HTTP önbelleğinin bunları URL bazında (Authorization'dan bağımsız) saklayıp
  // farklı bir kullanıcıya sunmasını engelle. /uploads statik dosyaları bundan etkilenmez.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api")) {
      res.setHeader("Cache-Control", "no-store");
    }
    next();
  });

  const webBaseUrl = config.get<string>("WEB_BASE_URL") ?? "http://localhost:3000";
  const extraOrigins = (config.get<string>("CORS_ORIGINS") ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = [webBaseUrl, ...extraOrigins];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS ile izin verilmeyen origin: ${origin}`), false);
      }
    },
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      // class-validator'ın öntanımlı İngilizce mesajları hiçbir zaman kullanıcıya
      // ulaşmasın — tüm doğrulama hataları burada tek noktadan Türkçeye çevrilir.
      exceptionFactory: (errors) => {
        const messages = flattenValidationErrors(errors).map(translateValidationMessage);
        return new BadRequestException(messages.join(" "));
      },
    }),
  );
  app.setGlobalPrefix("api");

  const port = config.get<number>("PORT") ?? 3001;
  await app.listen(port);
  console.log(`İmece Burada API http://localhost:${port}/api adresinde çalışıyor`);
}

bootstrap();
