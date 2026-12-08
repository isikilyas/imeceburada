"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api-client";
import { useLocale } from "@/lib/i18n/locale-context";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_SIZE_MB = MAX_SIZE_BYTES / (1024 * 1024);

export function ResumeUploader({ fileName }: { fileName?: string | null }) {
  const { t } = useLocale();
  const { authFetch } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError(t("formComponents.resumeUploader.invalidFileType"));
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError(t("formComponents.resumeUploader.fileTooLarge", { size: MAX_SIZE_MB }));
      return;
    }

    setError(null);
    setSuccess(false);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      await authFetch("/users/me/candidate-resume", { method: "POST", body: formData });
      queryClient.invalidateQueries({ queryKey: ["my-candidate-profile"] });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("formComponents.resumeUploader.uploadFailed"));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setSuccess(false);
    setIsUploading(true);
    try {
      await authFetch("/users/me/candidate-resume", { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey: ["my-candidate-profile"] });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("formComponents.resumeUploader.removeFailed"));
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div>
      {fileName && <p className="mb-1.5 text-sm text-silver-300">{t("formComponents.resumeUploader.currentFile", { name: fileName })}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-gold-500 hover:text-gold-400 disabled:opacity-60"
        >
          {isUploading
            ? t("common.loading")
            : fileName
              ? t("formComponents.resumeUploader.change")
              : t("formComponents.resumeUploader.upload")}
        </button>
        {fileName && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={isUploading}
            className="rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-500 transition hover:border-red-500 hover:text-red-400 disabled:opacity-60"
          >
            {t("formComponents.resumeUploader.remove")}
          </button>
        )}
      </div>
      <p className="mt-1.5 text-xs text-silver-500">{t("formComponents.resumeUploader.hint", { size: MAX_SIZE_MB })}</p>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      {success && <p className="mt-1 text-xs text-green-400">{t("formComponents.resumeUploader.saved")}</p>}
      <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleFileChange} className="hidden" />
    </div>
  );
}
