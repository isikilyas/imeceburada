"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { SubcontractorDirectoryDetailDto, TRADE_CATEGORIES } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ShareButton } from "@/components/share-button";
import { WhatsAppContactButton } from "@/components/whatsapp-contact-button";
import { PhoneCallButton } from "@/components/phone-call-button";
import { DetailSkeleton } from "@/components/detail-skeleton";
import { API_ORIGIN } from "@/lib/api-client";

export default function SubcontractorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();

  const { data: subcontractor, isLoading, error } = useQuery({
    queryKey: ["subcontractor", id],
    queryFn: () => authFetch<SubcontractorDirectoryDetailDto>(`/subcontractors/${id}`),
    enabled: !!user,
  });

  if (authLoading) return <DetailSkeleton />;
  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-gold-500/30 bg-ink-900 p-6 text-center">
        <p className="text-silver-300">Bu taşeron profilini görmek için giriş yapmalısın.</p>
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
  if (error) return <p className="text-red-400">{(error as Error).message}</p>;
  if (!subcontractor) return null;

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold text-silver-200">{subcontractor.companyName}</h1>
        <ShareButton
          text={t("subcontractorDetail.shareText", { name: subcontractor.companyName, city: subcontractor.city })}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-green-500 hover:text-green-400"
        />
      </div>
      <p className="mt-1 text-silver-500">
        {subcontractor.city}
        {subcontractor.district ? ` / ${subcontractor.district}` : ""}
      </p>

      {subcontractor.phone ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <PhoneCallButton
            phone={subcontractor.phone}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-gold-500 px-4 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-gold-400 sm:flex-none"
          />
          <WhatsAppContactButton
            phone={subcontractor.phone}
            message={t("subcontractorDetail.contactMessage", { name: subcontractor.companyName })}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-500 sm:flex-none"
          />
        </div>
      ) : subcontractor.phoneVisible ? (
        <p className="mt-3 text-sm text-silver-500">
          İletişim bilgisi sadece işveren hesaplarına (Şirket/Taşeron) açık.
        </p>
      ) : (
        <p className="mt-3 text-sm text-silver-500">
          Bu taşeron iletişim numarasını paylaşmamış — mesajlaşmak için platformdaki başvuru/teklif akışını kullanman gerekebilir.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {subcontractor.tradeCategories.map((v) => (
          <span key={v} className="inline-block rounded-full bg-ink-800 px-3 py-1 text-xs text-gold-400">
            {TRADE_CATEGORIES.find((t) => t.value === v)?.label ?? v}
          </span>
        ))}
      </div>

      {subcontractor.description && (
        <p className="mt-4 text-sm text-silver-400">{subcontractor.description}</p>
      )}

      {subcontractor.portfolioItems.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-silver-300">{t("portfolio.heading")}</h2>
          <div className="space-y-4">
            {subcontractor.portfolioItems.map((item) => (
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
    </div>
  );
}