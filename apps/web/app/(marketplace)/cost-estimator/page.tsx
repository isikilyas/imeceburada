"use client";

import { FormEvent, useState } from "react";
import { CostEstimateResult, HOUSING_TYPE_OPTIONS, HousingType, TURKISH_PROVINCES } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, selectClass } from "@/components/form";
import { FormSkeleton } from "@/components/form-skeleton";

export default function CostEstimatorPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();

  const [city, setCity] = useState(TURKISH_PROVINCES[0]);
  const [housingType, setHousingType] = useState<HousingType>(HOUSING_TYPE_OPTIONS[2].value);
  const [residentialArea, setResidentialArea] = useState(100);
  const [commercialArea, setCommercialArea] = useState(0);
  const [commonArea, setCommonArea] = useState(20);
  const [retainingWallArea, setRetainingWallArea] = useState(0);
  const [floorCount, setFloorCount] = useState(1);
  const [openParkingArea, setOpenParkingArea] = useState(0);
  const [closedParkingArea, setClosedParkingArea] = useState(0);
  const [hasPool, setHasPool] = useState(false);

  const [result, setResult] = useState<CostEstimateResult | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setError(null);
    try {
      const params = new URLSearchParams({
        city,
        housingType,
        residentialArea: String(residentialArea),
        commercialArea: String(commercialArea),
        commonArea: String(commonArea),
        retainingWallArea: String(retainingWallArea),
        floorCount: String(floorCount),
        openParkingArea: String(openParkingArea),
        closedParkingArea: String(closedParkingArea),
        hasPool: String(hasPool),
      });
      const data = await authFetch<CostEstimateResult>(`/cost-estimator?${params.toString()}`);
      setResult(data);
      setStatus("idle");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("costEstimator.submitFailed"));
      setStatus("error");
    }
  }

  if (authLoading) return <FormSkeleton rows={5} />;
  if (user?.role !== "COMPANY") return <p className="text-silver-500">{t("costEstimator.roleGuard")}</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold text-silver-300">{t("costEstimator.heading")}</h1>
      <p className="mb-6 text-sm text-silver-500">{t("costEstimator.subheading")}</p>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-ink-700 bg-ink-900 p-6">
        <Field label={t("costEstimator.cityLabel")}>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
            {TURKISH_PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("costEstimator.housingTypeLabel")}>
          <select
            value={housingType}
            onChange={(e) => setHousingType(e.target.value as HousingType)}
            className={selectClass}
          >
            {HOUSING_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("costEstimator.residentialAreaLabel")}>
          <input
            type="number"
            min={0}
            max={500000}
            value={residentialArea}
            onChange={(e) => setResidentialArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.commercialAreaLabel")}>
          <input
            type="number"
            min={0}
            max={500000}
            value={commercialArea}
            onChange={(e) => setCommercialArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.commonAreaLabel")}>
          <input
            type="number"
            min={0}
            max={500000}
            value={commonArea}
            onChange={(e) => setCommonArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.retainingWallAreaLabel")}>
          <input
            type="number"
            min={0}
            max={500000}
            value={retainingWallArea}
            onChange={(e) => setRetainingWallArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.floorCountLabel")}>
          <input
            type="number"
            min={1}
            max={200}
            value={floorCount}
            onChange={(e) => setFloorCount(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.openParkingAreaLabel")}>
          <input
            type="number"
            min={0}
            max={100000}
            value={openParkingArea}
            onChange={(e) => setOpenParkingArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field label={t("costEstimator.closedParkingAreaLabel")}>
          <input
            type="number"
            min={0}
            max={100000}
            value={closedParkingArea}
            onChange={(e) => setClosedParkingArea(Number(e.target.value))}
            className={inputClass}
          />
        </Field>

        <label className="flex items-center gap-2 text-sm text-silver-300">
          <input type="checkbox" checked={hasPool} onChange={(e) => setHasPool(e.target.checked)} />
          {t("costEstimator.hasPoolLabel")}
        </label>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={status === "submitting"}
          className="w-full rounded-lg bg-gold-500 px-4 py-2.5 font-semibold text-ink-950 transition hover:bg-gold-400 disabled:opacity-60"
        >
          {status === "submitting" ? t("costEstimator.submittingButton") : t("costEstimator.submitButton")}
        </button>
      </form>

      {result && (
        <div className="mt-6 space-y-3 rounded-xl border border-gold-500/30 bg-gold-500/5 p-6">
          <h2 className="text-lg font-semibold text-gold-400">{t("costEstimator.resultHeading")}</h2>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400">{t("costEstimator.costPerSqmLabel")}</span>
            <span className="font-semibold text-silver-200">
              {result.costPerSquareMeterMin.toLocaleString("tr-TR")} – {result.costPerSquareMeterMax.toLocaleString("tr-TR")} ₺
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400">{t("costEstimator.totalCostLabel")}</span>
            <span className="text-xl font-bold text-gold-400">
              {result.totalCostMin.toLocaleString("tr-TR")} – {result.totalCostMax.toLocaleString("tr-TR")} ₺
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400">{t("costEstimator.shareBreakdownLabel")}</span>
            <span className="text-sm text-silver-300">
              %{result.laborSharePercent} / %{result.materialSharePercent}
            </span>
          </div>

          <p className="border-t border-ink-700 pt-3 text-xs text-silver-500">
            {result.usedLiveWageData
              ? t("costEstimator.liveDataNote", {
                  sampleSize: result.liveWageSampleSize,
                  average: result.liveWageAverage ?? 0,
                })
              : t("costEstimator.baselineNote")}
          </p>

          <p className="text-xs text-silver-600">{t("costEstimator.disclaimer")}</p>
        </div>
      )}
    </div>
  );
}
