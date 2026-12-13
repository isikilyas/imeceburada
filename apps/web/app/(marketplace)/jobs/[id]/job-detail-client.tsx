"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { JobPostingDto, TRADE_CATEGORIES } from "@imeceburada/shared";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ShareButton } from "@/components/share-button";
import { FavoriteButton } from "@/components/favorite-button";
import { VerifiedBadge } from "@/components/verified-badge";
import { StarRating } from "@/components/star-rating";
import { DetailSkeleton } from "@/components/detail-skeleton";
import { API_ORIGIN } from "@/lib/api-client";

export function JobDetailClient() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();
  const [applyState, setApplyState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [applyError, setApplyError] = useState<string | null>(null);
  const [expectedWage, setExpectedWage] = useState("");

  const {
    data: job,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["job", id],
    queryFn: () => authFetch<JobPostingDto>(`/jobs/${id}`),
    enabled: !!user,
  });

  async function handleApply() {
    setApplyState("submitting");
    setApplyError(null);
    try {
      await authFetch(`/applications`, {
        method: "POST",
        body: JSON.stringify({ jobId: id, expectedWage: expectedWage ? Number(expectedWage) : undefined }),
      });
      setApplyState("done");
    } catch (err) {
      setApplyError(err instanceof ApiError ? err.message : "Başvuru gönderilemedi");
      setApplyState("error");
    }
  }

  if (authLoading) return <DetailSkeleton />;
  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-gold-500/30 bg-ink-900 p-6 text-center">
        <p className="text-silver-300">İlan detayını ve iletişim bilgilerini görmek için giriş yapmalısın.</p>
        <Link
          href="/login"
          className="mt-3 inline-block rounded-md bg-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-gold-400"
        >
          Giriş Yap
        </Link>
      </div>
    );
  }
  if (isLoading) return <DetailSkeleton />;
  if (isError)
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-red-500/30 bg-red-500/5 p-6 text-center">
        <p className="text-silver-300">İlan yüklenirken bir sorun oluştu.</p>
        <button
          onClick={() => refetch()}
          className="mt-3 rounded-md border border-ink-700 px-4 py-2 text-sm text-silver-300 hover:border-gold-500 hover:text-gold-400"
        >
          Tekrar Dene
        </button>
      </div>
    );
  if (!job) return <p className="text-silver-500">İlan bulunamadı.</p>;

  const isCandidateListing = job.listingType === "PERSONNEL" || job.listingType === "TEAM";
  const canApply = user?.role === (isCandidateListing ? "CANDIDATE" : "SUBCONTRACTOR");

  const tradeLabel = TRADE_CATEGORIES.find((tc) => tc.value === job.tradeCategory)?.label ?? job.tradeCategory;
  const employmentLabel = t(`enums.employmentType.${job.employmentType}`);
  const listingTypeLabel = t(`enums.listingIntent.${job.listingType}`);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-2 text-xs text-silver-500">{listingTypeLabel}</p>
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-block rounded-full bg-ink-800 px-3 py-1 text-xs text-gold-400">{tradeLabel}</span>
        {job.isUrgent && (
          <span className="inline-block animate-pulse rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-400">
            Acil
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold text-silver-200">{job.title}</h1>
        <div className="flex shrink-0 items-center gap-1.5">
          <FavoriteButton listingType="JOB" listingId={job.id} className="border border-ink-700" />
          <ShareButton
            text={`🏗️ ${job.title} — ${job.companyName} (${job.city})\n${t("common.whatsappShareSuffix")}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-green-500 hover:text-green-400"
          />
        </div>
      </div>
      <p className="mt-1 flex items-center gap-1 text-silver-500">
        {job.companyName}
        {job.companyVerified && <VerifiedBadge />}
      </p>
      <div className="mt-1">
        <StarRating averageRating={job.averageRating} reviewCount={job.reviewCount} />
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-sm text-silver-500">
        <span>
          {job.city}
          {job.district ? ` / ${job.district}` : ""}
        </span>
        <span>·</span>
        <span>{employmentLabel}</span>
        {(job.salaryMin || job.salaryMax) && (
          <>
            <span>·</span>
            <span>
              {job.salaryMin ?? "?"} - {job.salaryMax ?? "?"} ₺
            </span>
          </>
        )}
      </div>

      <p className="mt-6 whitespace-pre-wrap text-silver-300">{job.description}</p>

      {!!job.companyPortfolioItems?.length && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-silver-300">{t("portfolio.heading")}</h2>
          <div className="space-y-4">
            {job.companyPortfolioItems.map((item) => (
              <div key={item.id}>
                <p className="mb-2 text-sm font-medium text-silver-300">{item.title}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {item.photoUrls.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={url}
                      src={`${API_ORIGIN}${url}`}
                      alt={item.title}
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8">
        {!canApply && (
          <p className="text-sm text-silver-500">
            {isCandidateListing
              ? "Bu ilana yalnızca personel hesapları başvurabilir."
              : "Bu ilana yalnızca taşeron hesapları başvurabilir."}
          </p>
        )}
        {canApply && applyState !== "done" && (
          <div className="max-w-xs space-y-3">
            <div>
              <label className="mb-1 block text-xs text-silver-500">Beklediğiniz Ücret (₺/ay, isteğe bağlı)</label>
              <input
                type="number"
                min={0}
                placeholder="Örn. 35000"
                value={expectedWage}
                onChange={(e) => setExpectedWage(e.target.value)}
                className="w-full rounded-md border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-silver-200 focus:border-gold-500 focus:outline-none"
              />
            </div>
            <button
              onClick={handleApply}
              disabled={applyState === "submitting"}
              className="rounded-md bg-gold-500 px-5 py-2.5 font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-60"
            >
              {applyState === "submitting" ? "Gönderiliyor..." : "Başvur"}
            </button>
          </div>
        )}
        {applyState === "done" && <p className="text-sm text-green-400">Başvurun alındı!</p>}
        {applyError && (
          <div className="mt-2 flex items-center gap-3">
            <p className="text-sm text-red-400">{applyError}</p>
            <button onClick={handleApply} className="text-sm text-gold-400 hover:underline">
              Tekrar dene
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
