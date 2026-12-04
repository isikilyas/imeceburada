"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

const STALE_BUILD_ERROR_PATTERN = /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|loading-chunk/i;
const STALE_BUILD_RELOAD_FLAG = "ib_stale_build_reload";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);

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
    <html lang="tr">
      <body className="flex min-h-screen items-center justify-center bg-ink-950 text-silver-300">
        <div className="mx-auto max-w-md p-6 text-center">
          <h1 className="mb-2 text-xl font-semibold text-silver-200">Bir şeyler ters gitti</h1>
          <p className="mb-6 text-sm text-silver-500">
            Beklenmedik bir hata oluştu. Sayfayı yenilemeyi deneyebilirsin.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-md bg-gold-500 px-5 py-2.5 font-medium text-ink-950 hover:bg-gold-400"
          >
            Sayfayı Yenile
          </button>
        </div>
      </body>
    </html>
  );
}
