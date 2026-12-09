"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-context";

/**
 * Panelim sayfalarının her birinde tekrarlanan "...Profilim" başlığı +
 * Profil Ayarları'na giden kart — tek yere toplandı.
 */
export function ProfileLinkCard({ headingKey, as = "h2" }: { headingKey: string; as?: "h1" | "h2" }) {
  const { t } = useLocale();
  const Heading = as;
  const headingClass = as === "h1" ? "mb-4 text-2xl font-semibold text-silver-300" : "mb-6 text-2xl font-semibold text-silver-300";

  return (
    <section>
      <Heading className={headingClass}>{t(headingKey)}</Heading>
      <Link
        href="/account"
        className="block rounded-lg border border-ink-800 bg-ink-900 p-4 text-sm text-gold-400 hover:border-gold-500"
      >
        {t("accountPanel.goToAccountLink")}
      </Link>
    </section>
  );
}
