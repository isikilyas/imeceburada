"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { ApiError, API_ORIGIN } from "@/lib/api-client";
import { useLocale } from "@/lib/i18n/locale-context";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_SIZE_MB = MAX_SIZE_BYTES / (1024 * 1024);

/** Ürün ilanı / referans proje gibi birden fazla görsel içerebilen kayıtlar için ortak çoklu fotoğraf yükleyici. */
export function MultiPhotoUploader({
  endpoint,
  photoUrls,
  max,
  invalidateKey,
}: {
  endpoint: string;
  photoUrls: string[];
  max: number;
  invalidateKey: unknown[];
}) {
  const { t } = useLocale();
  const { authFetch } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remaining = max - photoUrls.length;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;

    if (files.length > remaining) {
      setError(t("formComponents.photoUploader.tooManyFiles", { max }));
      return;
    }
    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(t("formComponents.photoUploader.invalidFileType"));
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError(t("formComponents.photoUploader.fileTooLarge", { size: MAX_SIZE_MB }));
        return;
      }
    }

    setError(null);
    setIsBusy(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("photos", file));
      await authFetch(endpoint, { method: "POST", body: formData });
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("formComponents.photoUploader.uploadFailed"));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRemove(url: string) {
    setError(null);
    setIsBusy(true);
    try {
      await authFetch(endpoint, { method: "DELETE", body: JSON.stringify({ url }) });
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("formComponents.photoUploader.removeFailed"));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photoUrls.map((url) => (
          <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-md border border-ink-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${API_ORIGIN}${url}`} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => handleRemove(url)}
              disabled={isBusy}
              className="absolute right-0.5 top-0.5 rounded-full bg-ink-950/80 px-1.5 text-xs text-silver-300 opacity-0 transition hover:text-red-400 group-hover:opacity-100 disabled:opacity-60"
              aria-label={t("formComponents.tradeCategory.remove")}
            >
              ×
            </button>
          </div>
        ))}
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="flex h-20 w-20 items-center justify-center rounded-md border border-dashed border-ink-700 text-xs text-silver-500 transition hover:border-gold-500 hover:text-gold-400 disabled:opacity-60"
          >
            {isBusy ? t("common.loading") : `+ ${t("formComponents.photoUploader.uploadListing")}`}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-silver-600">{t("formComponents.photoUploader.countHint", { count: photoUrls.length, max })}</p>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
