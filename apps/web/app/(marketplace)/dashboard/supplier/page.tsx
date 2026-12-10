"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MATERIAL_TYPES, MaterialListingDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { MultiPhotoUploader } from "@/components/multi-photo-uploader";
import { BetaBanner } from "@/components/beta-banner";
import { ListSkeleton } from "@/components/list-skeleton";
import { MyListingCard } from "@/components/my-listing-card";
import { ProfileLinkCard } from "@/components/profile-link-card";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function SupplierDashboardPage() {
  const { user, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ["my-material-listings"],
    queryFn: () => authFetch<MaterialListingDto[]>("/material-listings/mine"),
    enabled: user?.role === "SUPPLIER",
  });

  async function handleDeactivate(id: string) {
    if (!window.confirm(t("dashboard.supplier.deactivateConfirm"))) return;
    await authFetch(`/material-listings/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["my-material-listings"] });
  }

  const guard = useRoleGuard("SUPPLIER", t("dashboard.supplier.roleGuard"));
  if (guard) return guard;

  return (
    <div className="space-y-10">
      <BetaBanner />
      <ProfileLinkCard
        headingKey="dashboard.supplier.profileHeading"
        as="h1"
        membershipStatusLabelKey="dashboard.supplier.membershipStatusLink"
      />

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-silver-300">{t("common.myListings")}</h2>
          <Link href="/dashboard/supplier/new" className="text-sm font-medium text-gold-400 hover:underline">
            + {t("dashboard.supplier.newListingHeading")}
          </Link>
        </div>
        <div className="space-y-3">
          {isLoading && <ListSkeleton />}
          {listings?.length === 0 && <p className="text-silver-500">{t("dashboard.supplier.noListings")}</p>}
          {listings?.map((listing) => (
            <MyListingCard
              key={listing.id}
              title={MATERIAL_TYPES.find((m) => m.value === listing.materialType)?.label ?? listing.materialType}
              metaLine={`${listing.city}${listing.district ? ` / ${listing.district}` : ""} · ${listing.price} ₺/${listing.unit} · ${
                listing.status === "AVAILABLE" ? t("dashboard.supplier.statusActive") : t("dashboard.supplier.statusInactive")
              }`}
              actions={
                listing.status === "AVAILABLE" && (
                  <button onClick={() => handleDeactivate(listing.id)} className="text-silver-500 hover:text-red-400">
                    {t("dashboard.supplier.deactivateButton")}
                  </button>
                )
              }
            >
              <MultiPhotoUploader
                endpoint={`/material-listings/${listing.id}/photos`}
                photoUrls={listing.photoUrls}
                max={4}
                invalidateKey={["my-material-listings"]}
              />
            </MyListingCard>
          ))}
        </div>
      </section>
    </div>
  );
}
