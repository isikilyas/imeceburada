import { BadRequestException } from "@nestjs/common";
import { diskStorage } from "multer";
import { existsSync, mkdirSync, openSync, readSync, closeSync, renameSync, unlinkSync } from "fs";
import { join } from "path";
import { randomUUID } from "crypto";

/**
 * Railway'deki kalıcı disk (volume) servis başına tek klasörle sınırlı ve o da
 * zaten `uploads/`'a bağlı — bu yüzden özgeçmişler de kalıcı olsun diye
 * `uploads/resumes/` altında tutuluyor. Bu alt klasör main.ts'te ayrı bir
 * middleware ile public static serve'den AÇIKÇA engelleniyor (bkz. main.ts),
 * yani doğrudan URL ile asla erişilemez — sadece ownership kontrollü
 * `GET /applications/:id/resume` üzerinden.
 */
export const RESUMES_DIR = join(process.cwd(), "uploads", "resumes");
export function resumeUploadOptions() {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        if (!existsSync(RESUMES_DIR)) mkdirSync(RESUMES_DIR, { recursive: true });
        cb(null, RESUMES_DIR);
      },
      // Uzantı burada dosya adından DEĞİL, yükleme sonrası gerçek dosya
      // içeriğinden (magic bytes) belirlenir — bkz. finalizeUploadedResume.
      filename: (_req, _file, cb) => cb(null, randomUUID()),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, accept: boolean) => void) => {
      if (file.mimetype !== "application/pdf") {
        cb(new BadRequestException("Sadece PDF dosyaları yüklenebilir"), false);
        return;
      }
      cb(null, true);
    },
  };
}

/**
 * `fileFilter`'daki mimetype kontrolü istemcinin gönderdiği Content-Type'a
 * güvenir ve sahtelenebilir. Bu yüzden dosya diske yazıldıktan sonra gerçek
 * baytlarını (magic bytes, PDF için "%PDF") doğrulayıp uzantıyı SADECE bu
 * doğrulanmış türe göre belirliyoruz — istemcinin gönderdiği ad/mimetype
 * hiçbir zaman uzantıyı belirlemez.
 */
export function finalizeUploadedResume(file: Express.Multer.File): string {
  const fd = openSync(file.path, "r");
  const header = Buffer.alloc(4);
  readSync(fd, header, 0, 4, 0);
  closeSync(fd);

  const isPdf = header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46; // %PDF

  if (!isPdf) {
    unlinkSync(file.path);
    throw new BadRequestException("Dosya içeriği geçerli bir PDF değil");
  }

  const finalFilename = `${file.filename}.pdf`;
  renameSync(file.path, join(file.destination, finalFilename));
  return finalFilename;
}
