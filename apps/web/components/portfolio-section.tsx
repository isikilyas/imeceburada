"use client";

import { FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PortfolioItemDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { inputClass } from "@/components/form";
import { MultiPhotoUploader } from "@/components/multi-photo-uploader";

const QUERY_KEY = ["my-portfolio"];

/** Firma/taşeron panelinde referans proje (isim + en fazla 4 görsel) ekleyip yönetme bölümü. */
export function PortfolioSection({ maxItems }: { maxItems: number }) {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: items } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => authFetch<PortfolioItemDto[]>("/portfolio/mine"),
  });

  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await authFetch("/portfolio", { method: "POST", body: JSON.stringify({ title }) });
      setTitle("");
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("dashboard.form.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove(id: string) {
    if (!window.confirm(t("portfolio.deleteConfirm"))) return;
    await authFetch(`/portfolio/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  }

  const atLimit = (items?.length ?? 0) >= maxItems;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-silver-300">{t("portfolio.heading")}</h2>
        <span className="text-xs text-silver-500">
          {t("portfolio.countHint", { count: items?.length ?? 0, max: maxItems })}
        </span>
      </div>
      <p className="mb-4 text-xs text-silver-500">{t("portfolio.hint")}</p>

      <div className="space-y-4">
        {items?.map((item) => (
          <div key={item.id} className="rounded-lg border border-ink-800 bg-ink-900 p-4">
            <div className="flex items-start justify-between gap-4">
              <p className="font-medium text-silver-200">{item.title}</p>
              <button onClick={() => handleRemove(item.id)} className="text-sm text-silver-500 hover:text-red-400">
                {t("portfolio.deleteButton")}
              </button>
            </div>
            <div className="mt-3">
              <MultiPhotoUploader
                endpoint={`/portfolio/${item.id}/photos`}
                photoUrls={item.photoUrls}
                max={4}
                invalidateKey={QUERY_KEY}
              />
            </div>
          </div>
        ))}
      </div>

      {!atLimit && (
        <form onSubmit={handleCreate} className="mt-4 flex gap-2">
          <input
            required
            minLength={2}
            placeholder={t("portfolio.titlePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="shrink-0 rounded-md bg-gold-500 px-4 py-2 text-sm font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-60"
          >
            {t("portfolio.addButton")}
          </button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </section>
  );
}
