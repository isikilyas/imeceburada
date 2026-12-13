"use client";

import Link from "next/link";
import { MaterialListingDto } from "@imeceburada/shared";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { VerifiedBadge } from "@/components/verified-badge";
import { useLocale } from "@/lib/i18n/locale-context";

export function MaterialListingCard({ listing }: { listing: MaterialListingDto }) {
  const { t } = useLocale();
  return (
    <Link
      href={`/material-listings/${listing.id}`}
      className="block rounded-lg border border-ink-800 bg-ink-900 p-4 transition hover:border-gold-500"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ListingThumbnail photoUrl={listing.photoUrls[0]} icon="🧱" size={56} />
          <div>
            <h3 className="font-medium text-silver-200">{t(`enums.materialType.${listing.materialType}`)}</h3>
            <p className="flex items-center gap-1 text-sm text-silver-500">
              {listing.supplierName}
              {listing.supplierVerified && <VerifiedBadge />}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="rounded-full bg-ink-800 px-3 py-1 text-xs text-gold-400">
            {listing.city}
            {listing.district ? ` / ${listing.district}` : ""}
          </span>
          <FavoriteButton listingType="MATERIAL_LISTING" listingId={listing.id} />
        </div>
      </div>
      <p className="mt-3 text-sm text-gold-400">
        {listing.price} ₺/{listing.unit}
      </p>
    </Link>
  );
}
