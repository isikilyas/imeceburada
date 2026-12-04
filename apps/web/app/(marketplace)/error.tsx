"use client";

import { useEffect } from "react";
import { useLocale } from "@/lib/i18n/locale-context";

const STALE_BUILD_ERROR_PATTERN = /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|loading-chunk/i;
const STALE_BUILD_RELOAD_FLAG = "ib_stale_build_reload";

export default function MarketplaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLocale();
  useEffect(() => {
    console.error(error);

    // Yeni bir sürüm yayına alındığında, sekmesi açık kalmış bir kullanıcının eski JS
    // paketleri sunucuda artık bulunmayabilir — bu da "eski menü/eski görsel" şikayetine
    // yol açar. Böyle bir hata yakalanınca kullanıcıdan tıklama istemeden otomatik olarak
    // sayfayı bir kez yeniliyoruz; döngüye girmemek için tek seferlik bir bayrak kullanılıyor.
    if (STALE_BUILD_ERROR_PATTERN.test(error.message) && !sessionStorage.getItem(STALE_BUILD_RELOAD_FLAG)) {
      sessionStorage.setItem(STALE_BUILD_RELOAD_FLAG, "1");
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-5xl">⚠️</p>
      <div>
        <h1 className="text-xl font-semibold text-silver-200">{t("misc.error.heading")}</h1>
        <p className="mt-2 max-w-sm text-sm text-silver-500">
          {t("misc.error.description")}
        </p>
      </div>
      <button
        onClick={reset}
        className="rounded-md bg-gold-500 px-6 py-3 font-medium text-ink-950 transition hover:bg-gold-400"
      >
        {t("misc.error.retry")}
      </button>
    </div>
  );
}
