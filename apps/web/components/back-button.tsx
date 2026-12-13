"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "@/lib/i18n/locale-context";

export function BackButton() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push("/");
        }
      }}
      className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-gold-500/40 bg-ink-900 px-3 py-1.5 text-sm font-semibold text-silver-300 transition hover:border-gold-500 hover:bg-ink-800 hover:text-gold-400"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {t("components.backButton.label")}
    </button>
  );
}
