"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { MaterialListingDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ShareButton } from "@/components/share-button";
import { WhatsAppContactButton } from "@/components/whatsapp-contact-button";
import { EmailContactButton } from "@/components/email-contact-button";
import { FavoriteButton } from "@/components/favorite-button";
import { VerifiedBadge } from "@/components/verified-badge";
import { DetailSkeleton } from "@/components/detail-skeleton";
import { API_ORIGIN } from "@/lib/api-client";
import { maskPhone } from "@/lib/phone";

export function MaterialListingDetailClient() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLocale();
  const { user, isLoading: authLoading, authFetch } = useAuth();

  const {
    data: listing,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["material-listing", id],
    queryFn: () => authFetch<MaterialListingDto>(`/material-listings/${id}`),
    enabled: !!user,
  });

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
  if (!listing) return <p className="text-silver-500">İlan bulunamadı.</p>;

  const label = t(`enums.materialType.${listing.materialType}`);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold text-silver-200">{label}</h1>
        <div className="flex shrink-0 items-center gap-1.5">
          <FavoriteButton listingType="MATERIAL_LISTING" listingId={listing.id} className="border border-ink-700" />
          <ShareButton
            text={`🧱 ${label} — ${listing.city}\n${t("common.whatsappShareSuffix")}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-green-500 hover:text-green-400"
          />
        </div>
      </div>
      <p className="mt-1 flex items-center gap-1 text-silver-500">
        {listing.supplierName}
        {listing.supplierVerified && <VerifiedBadge />}
        <span>· {listing.city}</span>
      </p>
      {listing.photoUrls.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {listing.photoUrls.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              src={`${API_ORIGIN}${url}`}
              alt={label}
              className="aspect-square w-full rounded-lg object-cover"
            />
          ))}
        </div>
      )}
      <p className="mt-4 text-xl font-medium text-gold-400">
        {listing.price} ₺/{listing.unit}
      </p>
      <p className="mt-6 whitespace-pre-wrap text-silver-300">{listing.description}</p>
      {listing.supplierPhone || listing.supplierEmail ? (
        <div className="mt-8 rounded-lg border border-gold-500/40 bg-ink-900 p-4">
          <p className="text-sm text-silver-500">İletişim</p>
          {listing.supplierPhone && (
            <p className="mt-1 text-lg font-medium text-gold-400">{maskPhone(listing.supplierPhone)}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {listing.supplierPhone && (
              <WhatsAppContactButton
                phone={listing.supplierPhone}
                message={`Merhaba, platformunuzdaki ${label} ilanınızı gördüm. Sipariş için müsait misiniz?`}
              />
            )}
            {listing.supplierEmail && (
              <EmailContactButton email={listing.supplierEmail} subject={`${label} ilanı hakkında`} />
            )}
          </div>
        </div>
      ) : (
        <p className="mt-8 text-sm text-silver-500">
          Tedarikçi iletişim bilgisi paylaşmamış — şimdilik site dışından ulaşman gerekebilir.
        </p>
      )}
    </div>
  );
}
