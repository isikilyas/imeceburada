"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CreateMaterialListingInput, MATERIAL_TYPES, TURKISH_PROVINCES } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, selectClass } from "@/components/form";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { CustomTermInput } from "@/components/custom-term-input";
import { FormSkeleton } from "@/components/form-skeleton";

export default function NewSupplierListingPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [form, setForm] = useState<CreateMaterialListingInput>({
    materialType: MATERIAL_TYPES[0].value,
    city: TURKISH_PROVINCES[0],
    district: "",
    price: 0,
    description: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCustomMaterialType, setShowCustomMaterialType] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await authFetch("/material-listings", {
        method: "POST",
        body: JSON.stringify({ ...form, district: form.district || undefined }),
      });
      queryClient.invalidateQueries({ queryKey: ["my-material-listings"] });
      router.push("/dashboard/supplier");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("dashboard.form.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (authLoading) return <FormSkeleton rows={5} />;
  if (user?.role !== "SUPPLIER")
    return <p className="text-silver-500">{t("dashboard.supplier.roleGuard")}</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-semibold text-silver-300">{t("dashboard.supplier.newListingHeading")}</h1>
      <p className="mb-4 text-xs text-silver-500">{t("dashboard.supplier.publishHint")}</p>
      <form onSubmit={handleCreate} className="space-y-4">
        <Field label={t("filters.material")}>
          <select
            value={form.materialType}
            onChange={(e) => setForm({ ...form, materialType: e.target.value })}
            className={selectClass}
          >
            {MATERIAL_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label} ({m.unit})
              </option>
            ))}
          </select>
        </Field>
        <div>
          <button
            type="button"
            onClick={() => setShowCustomMaterialType((s) => !s)}
            className="text-xs text-silver-500 hover:text-gold-400"
          >
            {showCustomMaterialType ? "Listeden seç" : "Listede yok mu? Kendi terimini yaz"}
          </button>
          {showCustomMaterialType && (
            <div className="mt-2">
              <CustomTermInput
                type="MATERIAL_TYPE"
                onAdd={(v) => {
                  setForm({ ...form, materialType: v });
                  setShowCustomMaterialType(false);
                }}
              />
            </div>
          )}
        </div>
        <ProvinceDistrictSelect
          city={form.city}
          district={form.district ?? ""}
          onCityChange={(v) => setForm((prev) => ({ ...prev, city: v }))}
          onDistrictChange={(v) => setForm((prev) => ({ ...prev, district: v }))}
          allowEmptyDistrict
        />
        <Field label={t("dashboard.supplier.unitPriceLabel")}>
          <input
            type="number"
            min={1}
            required
            value={form.price || ""}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
        <Field label={t("dashboard.supplier.descriptionLabel")}>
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
