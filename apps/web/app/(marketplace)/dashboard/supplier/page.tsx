"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MATERIAL_TYPES, MaterialListingDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { MultiPhotoUploader } from "@/components/multi-photo-uploader";
import { BetaBanner } from "@/components/beta-banner";
import { FormSkeleton } from "@/components/form-skeleton";

export default function SupplierDashboardPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: listings } = useQuery({
    queryKey: ["my-material-listings"],
    queryFn: () => authFetch<MaterialListingDto[]>("/material-listings/mine"),
    enabled: user?.role === "SUPPLIER",
  });

  async function handleDeactivate(id: string) {
    if (!window.confirm(t("dashboard.supplier.deactivateConfirm"))) return;
    await authFetch(`/material-listings/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["my-material-listings"] });
  }

  if (authLoading) return <FormSkeleton rows={5} />;
  if (user?.role !== "SUPPLIER")
    return <p className="text-silver-500">{t("dashboard.supplier.roleGuard")}</p>;

  return (
    <div className="space-y-10">
      <BetaBanner />
      <section>
        <h1 className="mb-4 text-2xl font-semibold text-silver-300">{t("dashboard.supplier.profileHeading")}</h1>
        <Link
          href="/account"
          className="block rounded-lg border border-ink-800 bg-ink-900 p-4 text-sm text-gold-400 hover:border-gold-500"
        >
          {t("accountPanel.goToAccountLink")}
        </Link>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-silver-300">{t("common.myListings")}</h2>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/dashboard/supplier/new" className="font-medium text-gold-400 hover:underline">
              + {t("dashboard.supplier.newListingHeading")}
            </Link>
            <Link href="/membership" className="text-gold-400 hover:underline">
              {t("dashboard.supplier.membershipStatusLink")}
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {listings?.length === 0 && <p className="text-silver-500">{t("dashboard.supplier.noListings")}</p>}
          {listings?.map((listing) => (
            <div key={listing.id} className="rounded-lg border border-ink-800 bg-ink-900 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-silver-200">
                    {MATERIAL_TYPES.find((m) => m.value === listing.materialType)?.label ?? listing.materialType}
                  </p>
                  <p className="text-xs text-silver-500">
                    {listing.city}
                    {listing.district ? ` / ${listing.district}` : ""} · {listing.price} ₺/{listing.unit} ·{" "}
                    {listing.status === "AVAILABLE" ? t("dashboard.supplier.statusActive") : t("dashboard.supplier.statusInactive")}
                  </p>
                </div>
                {listing.status === "AVAILABLE" && (
                  <button
                    onClick={() => handleDeactivate(listing.id)}
                    className="text-sm text-silver-500 hover:text-red-400"
                  >
                    {t("dashboard.supplier.deactivateButton")}
                  </button>
                )}
              </div>
              <div className="mt-3">
                <MultiPhotoUploader
                  endpoint={`/material-listings/${listing.id}/photos`}
                  photoUrls={listing.photoUrls}
                  max={4}
                  invalidateKey={["my-material-listings"]}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
