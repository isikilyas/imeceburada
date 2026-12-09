"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-context";

/**
 * Panelim sayfalarının her birinde tekrarlanan "...Profilim" başlığı +
 * Profil Ayarları'na giden kart — tek yere toplandı.
 */
export function ProfileLinkCard({
  headingKey,
  as = "h2",
  membershipStatusLabelKey,
}: {
  headingKey: string;
  as?: "h1" | "h2";
  /** Hesap seviyesindeki üyelik durumu bilgisi — ilanlar değil profil/hesapla ilgili olduğu için burada gösterilir. */
  membershipStatusLabelKey?: string;
}) {
  const { t } = useLocale();
  const Heading = as;
  const headingClass = as === "h1" ? "text-2xl font-semibold text-silver-300" : "text-2xl font-semibold text-silver-300";

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Heading className={headingClass}>{t(headingKey)}</Heading>
        {membershipStatusLabelKey && (
          <Link href="/membership" className="text-sm text-gold-400 hover:underline">
            {t(membershipStatusLabelKey)}
          </Link>
        )}
      </div>
      <Link
        href="/account"
        className="block rounded-lg border border-ink-800 bg-ink-900 p-4 text-sm text-gold-400 hover:border-gold-500"
      >
        {t("accountPanel.goToAccountLink")}
      </Link>
    </section>
  );
}
