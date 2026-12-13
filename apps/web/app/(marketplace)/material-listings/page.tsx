"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { MATERIAL_TYPES, MaterialListingDto, PaginatedResult } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Field, selectClass } from "@/components/form";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { ListingsTabs } from "@/components/listings-tabs";
import { MaterialListingCard } from "@/components/material-listing-card";
import { ListSkeleton } from "@/components/list-skeleton";
import { Pagination } from "@/components/pagination";
import { useLocale } from "@/lib/i18n/locale-context";

export default function MaterialListingsPage() {
  const { user } = useAuth();
  const { t } = useLocale();
  const [materialType, setMaterialType] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [materialType, city, district]);

  const params = new URLSearchParams();
  if (materialType) params.set("materialType", materialType);
  if (city) params.set("city", city);
  if (district) params.set("district", district);
  params.set("page", String(page));

  const { data, isLoading } = useQuery({
    queryKey: ["material-listings", materialType, city, district, page],
    queryFn: () => apiFetch<PaginatedResult<MaterialListingDto>>(`/material-listings?${params.toString()}`),
  });

  return (
    <div>
      <ListingsTabs active="materials" />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-silver-300">{t("pages.materialListingsHeading")}</h1>
        {user?.role === "SUPPLIER" && (
          <Link
            href="/dashboard/supplier"
            className="rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400"
          >
            {t("common.newListing")}
          </Link>
        )}
      </div>

      <div className="mb-6 space-y-4 rounded-lg border border-ink-800 bg-ink-900/50 p-4">
        <Field label={t("filters.material")}>
          <select value={materialType} onChange={(e) => setMaterialType(e.target.value)} className={selectClass}>
            <option value="">{t("filters.allMaterials")}</option>
            {MATERIAL_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {t(`enums.materialType.${m.value}`)}
              </option>
            ))}
          </select>
        </Field>
        <ProvinceDistrictSelect
          city={city}
          district={district}
          onCityChange={setCity}
          onDistrictChange={setDistrict}
          allowEmptyCity
          allowEmptyDistrict
        />
      </div>

      {isLoading && <ListSkeleton count={6} columns={2} />}
      {!isLoading && data?.items.length === 0 && <p className="text-silver-500">{t("common.noResults")}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {data?.items.map((listing) => (
          <MaterialListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
    </div>
  );
}