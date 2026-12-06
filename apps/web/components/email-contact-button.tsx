"use client";

import { useLocale } from "@/lib/i18n/locale-context";

/** mailto: bağlantısı — gerçek e-posta sadece href'te, sayfa kaynağında maskelenmeden görünür olması burada bir sorun değil çünkü companyEmail zaten kullanıcının paylaşmayı seçtiği genel bir iletişim adresi. */
export function EmailContactButton({ email, subject, className }: { email: string; subject?: string; className?: string }) {
  const { t } = useLocale();
  const href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

  return (
    <a
      href={href}
      className={
        className ??
        "inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-gold-500 hover:text-gold-400"
      }
    >
      ✉️ {t("components.emailContactButton.contact")}
    </a>
  );
}
