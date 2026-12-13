"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ACCOUNT_CATEGORIES, PaginatedResult, SubcontractorDirectoryEntryDto, TRADE_CATEGORIES } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { TradeCategorySelect } from "@/components/trade-category-select";
import { Field, selectClass } from "@/components/form";
import { ListSkeleton } from "@/components/list-skeleton";
import { LoginModal } from "@/components/login-modal";
import { useLocale } from "@/lib/i18n/locale-context";

export default function SubcontractorDirectoryPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const [tradeCategory, setTradeCategory] = useState("");
  const [accountCategory, setAccountCategory] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [pendingSubcontractorId, setPendingSubcontractorId] = useState<string | null>(null);
  const [companyOnlyNotice, setCompanyOnlyNotice] = useState(false);

  const params = new URLSearchParams();
  if (tradeCategory) params.set("tradeCategory", tradeCategory);
  if (accountCategory) params.set("accountCategory", accountCategory);
  if (city) params.set("city", city);
  if (district) params.set("district", district);

  const { data, isLoading, error } = useQuery({
    queryKey: ["subcontractors", tradeCategory, accountCategory, city, district],
    queryFn: () => apiFetch<PaginatedResult<SubcontractorDirectoryEntryDto>>(`/subcontractors?${params.toString()}`),
  });

  const subcontractorAccountCategories = ACCOUNT_CATEGORIES.filter((c) => c.legacyRole === "SUBCONTRACTOR");

  if (authLoading) return <ListSkeleton count={4} columns={2} />;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-silver-300">{t("pages.subcontractorsHeading")}</h1>
      <p className="mb-6 text-sm text-silver-500">{t("pages.subcontractorsIntro")}</p>

      <div className="mb-6 space-y-3">
        <Field label={t("pages.accountCategoryFilterLabel")}>
          <select value={accountCategory} onChange={(e) => setAccountCategory(e.target.value)} className={selectClass}>
            <option value="">{t("filters.allAccountCategories")}</option>
            {subcontractorAccountCategories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.icon} {c.label}
              </option>
            ))}
          </select>
        </Field>
        <TradeCategorySelect value={tradeCategory} onChange={setTradeCategory} allowEmpty />
        <ProvinceDistrictSelect
          city={city}
          district={district}
          onCityChange={setCity}
          onDistrictChange={setDistrict}
          allowEmptyCity
          allowEmptyDistrict
        />
      </div>

      {isLoading && <ListSkeleton count={4} columns={2} />}
      {error && (
        <p className="text-sm text-red-400">
          {(error as Error).message ?? t("common.membershipRequiredError")}
        </p>
      )}
      {!isLoading && data?.items.length === 0 && <p className="text-silver-500">{t("common.noResults")}</p>}
      {companyOnlyNotice && (
        <p className="mb-3 rounded-md border border-gold-500/30 bg-ink-800 p-3 text-sm text-gold-400">
          {t("pages.subcontractorsCompanyOnlyNotice")}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {data?.items.map((s) => (
          <Link
            key={s.id}
            href={`/subcontractors/${s.id}`}
            onClick={(e) => {
              if (!user) {
                e.preventDefault();
                setPendingSubcontractorId(s.id);
              } else if (user.role !== "COMPANY" && user.role !== "SUBCONTRACTOR") {
                e.preventDefault();
                setCompanyOnlyNotice(true);
              }
            }}
            className="block rounded-lg border border-ink-800 bg-ink-900 p-4 hover:border-gold-500"
          >
            <p className="font-medium text-silver-200">{s.companyName}</p>
            <p className="text-sm text-silver-500">
              {s.city}
              {s.district ? ` / ${s.district}` : ""}
            </p>
            <p className="mt-1 text-[11px] text-silver-500">
              {ACCOUNT_CATEGORIES.find((a) => a.value === s.accountCategory)?.icon}{" "}
              {ACCOUNT_CATEGORIES.find((a) => a.value === s.accountCategory)?.label}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {s.tradeCategories.map((v) => (
                <span key={v} className="rounded-full bg-ink-800 px-2.5 py-0.5 text-xs text-gold-400">
                  {TRADE_CATEGORIES.find((t) => t.value === v)?.label ?? v}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>

      <LoginModal
        open={pendingSubcontractorId !== null}
        onClose={() => setPendingSubcontractorId(null)}
        onSuccess={() => {
          if (pendingSubcontractorId) router.push(`/subcontractors/${pendingSubcontractorId}`);
        }}
      />
    </div>
  );
}