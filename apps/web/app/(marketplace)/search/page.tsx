"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  CandidateDirectoryEntryDto,
  EquipmentListingDto,
  JobPostingDto,
  MATERIAL_TYPES,
  MaterialListingDto,
  PaginatedResult,
  SubcontractorDirectoryEntryDto,
  TRADE_CATEGORIES,
} from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { useLocale } from "@/lib/i18n/locale-context";
import { JobCard } from "@/components/job-card";
import { EquipmentCard } from "@/components/equipment-card";
import { FavoriteButton } from "@/components/favorite-button";
import { SearchBox } from "@/components/search-box";
import { Avatar } from "@/components/avatar";

function SearchResults() {
  const params = useSearchParams();
  const { t } = useLocale();
  const q = params.get("q") ?? "";

  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["search-jobs", q],
    queryFn: () => apiFetch<PaginatedResult<JobPostingDto>>(`/jobs?q=${encodeURIComponent(q)}&pageSize=10`),
    enabled: q.length > 0,
  });
  const { data: equipment, isLoading: equipmentLoading } = useQuery({
    queryKey: ["search-equipment", q],
    queryFn: () => apiFetch<PaginatedResult<EquipmentListingDto>>(`/equipment?q=${encodeURIComponent(q)}&pageSize=10`),
    enabled: q.length > 0,
  });
  const { data: materials, isLoading: materialsLoading } = useQuery({
    queryKey: ["search-materials", q],
    queryFn: () =>
      apiFetch<PaginatedResult<MaterialListingDto>>(`/material-listings?q=${encodeURIComponent(q)}&pageSize=10`),
    enabled: q.length > 0,
  });
  const { data: candidates, isLoading: candidatesLoading } = useQuery({
    queryKey: ["search-candidates", q],
    queryFn: () =>
      apiFetch<PaginatedResult<CandidateDirectoryEntryDto>>(`/candidates?q=${encodeURIComponent(q)}&pageSize=10`),
    enabled: q.length > 0,
  });
  const { data: subcontractors, isLoading: subcontractorsLoading } = useQuery({
    queryKey: ["search-subcontractors", q],
    queryFn: () =>
      apiFetch<PaginatedResult<SubcontractorDirectoryEntryDto>>(`/subcontractors?q=${encodeURIComponent(q)}&pageSize=10`),
    enabled: q.length > 0,
  });

  const isLoading =
    jobsLoading || equipmentLoading || materialsLoading || candidatesLoading || subcontractorsLoading;
  const totalResults =
    (jobs?.items.length ?? 0) +
    (equipment?.items.length ?? 0) +
    (materials?.items.length ?? 0) +
    (candidates?.items.length ?? 0) +
    (subcontractors?.items.length ?? 0);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold text-silver-300">{t("search.heading")}</h1>
      <p className="mb-6 text-sm text-silver-500">
        {q ? t("search.resultsFor", { q }) : t("search.promptEmpty")}
      </p>

      <div className="mb-6 max-w-md lg:hidden">
        <SearchBox />
      </div>

      {q && isLoading && <p className="text-silver-500">{t("search.searching")}</p>}
      {q && !isLoading && totalResults === 0 && <p className="text-silver-500">{t("common.noResults")}</p>}

      {!!jobs?.items.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-silver-300">{t("search.jobsHeading", { count: jobs.items.length })}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {jobs.items.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>
      )}

      {!!equipment?.items.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-silver-300">{t("search.equipmentHeading", { count: equipment.items.length })}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {equipment.items.map((listing) => (
              <EquipmentCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {!!materials?.items.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-silver-300">{t("search.materialsHeading", { count: materials.items.length })}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {materials.items.map((listing) => (
              <Link
                key={listing.id}
                href={`/material-listings/${listing.id}`}
                className="block rounded-lg border border-ink-800 bg-ink-900 p-4 hover:border-gold-500"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-medium text-silver-200">
                      {MATERIAL_TYPES.find((m) => m.value === listing.materialType)?.label ?? listing.materialType}
                    </h3>
                    <p className="text-sm text-silver-500">{listing.supplierName}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded-full bg-ink-800 px-3 py-1 text-xs text-gold-400">{listing.city}</span>
                    <FavoriteButton listingType="MATERIAL_LISTING" listingId={listing.id} />
                  </div>
                </div>
                <p className="mt-3 text-sm text-gold-400">
                  {listing.price} ₺/{listing.unit}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!!candidates?.items.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-silver-300">
            {t("search.candidatesHeading", { count: candidates.items.length })}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {candidates.items.map((c) => (
              <Link
                key={c.id}
                href={`/candidates/${c.id}`}
                className="block rounded-lg border border-ink-800 bg-ink-900 p-4 hover:border-gold-500"
              >
                <div className="flex items-center gap-3">
                  <Avatar photoUrl={c.photoUrl} size={40} />
                  <div>
                    <p className="font-medium text-silver-200">{c.fullName}</p>
                    <p className="text-xs text-silver-500">
                      {c.city}
                      {c.district ? ` / ${c.district}` : ""}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gold-400">
                  {TRADE_CATEGORIES.find((t) => t.value === c.primaryTradeCategory)?.label ?? c.primaryTradeCategory}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!!subcontractors?.items.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-silver-300">
            {t("search.subcontractorsHeading", { count: subcontractors.items.length })}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subcontractors.items.map((s) => (
              <Link
                key={s.id}
                href={`/subcontractors/${s.id}`}
                className="block rounded-lg border border-ink-800 bg-ink-900 p-4 hover:border-gold-500"
              >
                <p className="font-medium text-silver-200">{s.companyName}</p>
                <p className="text-xs text-silver-500">
                  {s.city}
                  {s.district ? ` / ${s.district}` : ""}
                </p>
                {s.tradeCategories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.tradeCategories.slice(0, 4).map((v) => (
                      <span key={v} className="rounded-full bg-ink-800 px-2 py-0.5 text-[11px] text-gold-400">
                        {TRADE_CATEGORIES.find((t) => t.value === v)?.label ?? v}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function SearchPage() {
  const { t } = useLocale();
  return (
    <Suspense fallback={<p className="text-silver-500">{t("common.loading")}</p>}>
      <SearchResults />
    </Suspense>
  );
}
