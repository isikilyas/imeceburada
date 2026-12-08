"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  CreateJobInput,
  EMPLOYMENT_TYPES,
  EmploymentType,
  LISTING_INTENTS,
  ListingIntent,
  TRADE_CATEGORIES,
  TRADE_FIELDS,
  TURKISH_PROVINCES,
} from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, selectClass } from "@/components/form";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { TradeCategorySelect } from "@/components/trade-category-select";
import { FormSkeleton } from "@/components/form-skeleton";

export default function NewCompanyJobPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [form, setForm] = useState<CreateJobInput>({
    title: "",
    listingType: "PERSONNEL",
    tradeCategory: TRADE_FIELDS[0].branches[0].professions[0].value,
    city: TURKISH_PROVINCES[0],
    district: "",
    employmentType: "DAILY",
    isUrgent: false,
    description: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const tradeLabel = TRADE_CATEGORIES.find((tc) => tc.value === form.tradeCategory)?.label ?? form.tradeCategory;
      await authFetch("/jobs", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          title: `${tradeLabel} Aranıyor`,
          district: form.district || undefined,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
      router.push("/dashboard/company");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("dashboard.form.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (authLoading) return <FormSkeleton rows={5} />;
  if (user?.role !== "COMPANY") return <p className="text-silver-500">{t("dashboard.company.roleGuard")}</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-silver-300">{t("dashboard.company.newJobHeading")}</h1>
      <form onSubmit={handleCreate} className="space-y-4">
        <Field label={t("dashboard.company.listingTypeLabel")}>
          <select
            value={form.listingType}
            onChange={(e) => setForm({ ...form, listingType: e.target.value as ListingIntent })}
            className={selectClass}
          >
            {LISTING_INTENTS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <TradeCategorySelect
          value={form.tradeCategory}
          onChange={(v) => setForm({ ...form, tradeCategory: v })}
        />
        <ProvinceDistrictSelect
          city={form.city}
          district={form.district ?? ""}
          onCityChange={(v) => setForm((prev) => ({ ...prev, city: v }))}
          onDistrictChange={(v) => setForm((prev) => ({ ...prev, district: v }))}
          allowEmptyDistrict
        />
        <Field label={t("filters.employmentType")}>
          <select
            value={form.employmentType}
            onChange={(e) => setForm({ ...form, employmentType: e.target.value as EmploymentType })}
            className={selectClass}
          >
            {EMPLOYMENT_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("dashboard.company.minSalaryLabel")}>
            <input
              type="number"
              min={0}
              value={form.salaryMin ?? ""}
              onChange={(e) => setForm({ ...form, salaryMin: e.target.value ? Number(e.target.value) : undefined })}
              className={inputClass}
            />
          </Field>
          <Field label={t("dashboard.company.maxSalaryLabel")}>
            <input
              type="number"
              min={0}
              value={form.salaryMax ?? ""}
              onChange={(e) => setForm({ ...form, salaryMax: e.target.value ? Number(e.target.value) : undefined })}
              className={inputClass}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-silver-300">
          <input
            type="checkbox"
            checked={form.isUrgent ?? false}
            onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })}
          />
          {t("dashboard.company.urgentLabel")}
        </label>
        <Field label={t("dashboard.company.descriptionLabel")}>
          <textarea
            required
            minLength={10}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputClass}
          />
        </Field>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-gold-500 py-2.5 font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-60"
        >
          {isSubmitting ? t("dashboard.form.creating") : t("dashboard.form.publish")}
        </button>
      </form>
    </div>
  );
}
