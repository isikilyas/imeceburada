"use client";

import { useLocale } from "@/lib/i18n/locale-context";

interface StoreBadgeProps {
  href: string;
  className?: string;
}

const badgeBase =
  "group inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl border border-gold-500/30 bg-gradient-to-b from-ink-700 to-black px-3 text-white shadow-[0_0_0_1px_rgba(212,175,55,0.08),0_4px_14px_rgba(0,0,0,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-gold-400/70 hover:shadow-[0_0_0_1px_rgba(230,200,105,0.25),0_0_24px_rgba(212,175,55,0.35),0_8px_18px_rgba(0,0,0,0.5)] sm:h-14 sm:flex-initial sm:justify-start sm:gap-2.5 sm:px-4";
const iconClass = "h-6 w-6 shrink-0 text-gold-400 transition group-hover:text-gold-300 sm:h-7 sm:w-7";
const textWrapClass = "min-w-0 truncate leading-tight";
const kickerClass = "block truncate text-[9px] font-medium tracking-wide text-white/75 sm:text-[10px]";
const titleClass = "-mt-0.5 block truncate text-sm font-semibold tracking-tight sm:text-base";

/** Apple'ın resmi "Download on the App Store" rozetiyle aynı düzende, sade bir yeniden çizim. */
export function AppStoreBadge({ href, className = "" }: StoreBadgeProps) {
  const { t } = useLocale();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${badgeBase} ${className}`}>
      <svg viewBox="0 0 24 24" className={`${iconClass} fill-current`}>
        <path d="M17.05 12.536c-.02-2.09 1.708-3.09 1.785-3.14-.977-1.428-2.497-1.624-3.037-1.646-1.293-.132-2.523.762-3.178.762-.657 0-1.667-.744-2.744-.724-1.412.02-2.714.82-3.44 2.083-1.468 2.542-.375 6.31 1.055 8.373.7 1.01 1.532 2.145 2.626 2.105 1.055-.043 1.454-.681 2.73-.681 1.274 0 1.632.68 2.747.658 1.135-.02 1.854-1.03 2.55-2.045.804-1.172 1.135-2.307 1.153-2.366-.025-.011-2.213-.85-2.235-3.38l-.012.001z" />
        <path d="M14.964 6.16c.582-.705.975-1.685.867-2.66-.838.034-1.852.558-2.454 1.263-.54.622-1.013 1.62-.885 2.577.933.073 1.887-.474 2.472-1.18z" />
      </svg>
      <span className={textWrapClass}>
        <span className={kickerClass}>{t("components.storeBadges.appStore.kicker")}</span>
        <span className={titleClass}>{t("components.storeBadges.appStore.title")}</span>
      </span>
    </a>
  );
}

/** Google Play'in resmi rozetiyle aynı düzende, sade bir yeniden çizim. */
export function GooglePlayBadge({ href, className = "" }: StoreBadgeProps) {
  const { t } = useLocale();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${badgeBase} ${className}`}>
      <svg viewBox="0 0 24 24" className={iconClass}>
        <path d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1L13 12.5v-.1L3.7 2.2l-.1.1z" fill="#00D9FF" />
        <path d="M16.1 15.6l-3.1-3.1v-.1l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1-.2z" fill="#FFCE00" />
        <path d="M16.2 15.5L13 12.4 3.6 21.8c.4.4 1 .4 1.7.1l10.9-6.4" fill="#FF3A44" />
        <path d="M16.2 9.3L5.3 3c-.7-.4-1.3-.3-1.7.1L13 12.4l3.2-3.1z" fill="#00D95F" />
      </svg>
      <span className={textWrapClass}>
        <span className={kickerClass}>{t("components.storeBadges.googlePlay.kicker")}</span>
        <span className={titleClass}>{t("components.storeBadges.googlePlay.title")}</span>
      </span>
    </a>
  );
}
