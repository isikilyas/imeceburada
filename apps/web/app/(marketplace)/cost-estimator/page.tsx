"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  CommercialType,
  CompanyProfileDto,
  ConstructionScope,
  CostEstimateDetailDto,
  CostEstimateResult,
  ProjectType,
  TURKISH_PROVINCES,
} from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError, API_ORIGIN } from "@/lib/api-client";
import { Field, inputClass, selectClass } from "@/components/form";
import { FormError } from "@/components/form-error";
import { useRoleGuard } from "@/lib/use-role-guard";

const DEBOUNCE_MS = 500;

function formatTl(value: number) {
  return Math.round(value).toLocaleString("tr-TR");
}

const PROJECT_TYPE_LABEL_KEYS: Record<ProjectType, string> = {
  APARTMENT: "costEstimator.projectTypeApartment",
  VILLA: "costEstimator.projectTypeVilla",
  DETACHED_HOUSE: "costEstimator.projectTypeDetachedHouse",
  COMMERCIAL: "costEstimator.projectTypeCommercial",
};

const COMMERCIAL_TYPE_LABEL_KEYS: Record<CommercialType, string> = {
  SHOP: "costEstimator.commercialTypeShop",
  OFFICE: "costEstimator.commercialTypeOffice",
  WAREHOUSE: "costEstimator.commercialTypeWarehouse",
  FACTORY: "costEstimator.commercialTypeFactory",
  OTHER: "costEstimator.commercialTypeOther",
};

export default function CostEstimatorPage() {
  const { t } = useLocale();
  return (
    <Suspense fallback={<p className="text-silver-500">{t("common.loading")}</p>}>
      <CostEstimatorPageContent />
    </Suspense>
  );
}

function CostEstimatorPageContent() {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const estimateId = searchParams.get("estimateId");

  const [projectName, setProjectName] = useState("");
  const [city, setCity] = useState(TURKISH_PROVINCES[0]);
  const [constructionScope, setConstructionScope] = useState<ConstructionScope>("BOTH");
  const [projectType, setProjectType] = useState<ProjectType>("APARTMENT");
  const [commercialType, setCommercialType] = useState<CommercialType>("SHOP");
  const [blockCount, setBlockCount] = useState("");
  const [landArea, setLandArea] = useState("");
  const [footprintArea, setFootprintArea] = useState("");
  const [basementFloorCount, setBasementFloorCount] = useState("");
  const [residentialArea, setResidentialArea] = useState("");
  const [commercialArea, setCommercialArea] = useState("");
  const [commonArea, setCommonArea] = useState("");
  const [retainingWallArea, setRetainingWallArea] = useState("");
  const [poolArea, setPoolArea] = useState("");

  const [result, setResult] = useState<CostEstimateResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const [quoteMode, setQuoteMode] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const { data: companyProfile } = useQuery({
    queryKey: ["my-company-profile"],
    queryFn: () => authFetch<CompanyProfileDto>("/users/me/profile"),
    enabled: quoteMode,
  });

  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!estimateId) return;
    authFetch<CostEstimateDetailDto>(`/cost-estimator/estimates/${estimateId}`).then((estimate) => {
      const input = estimate.input;
      setProjectName(estimate.projectName);
      setCity(input.city);
      setConstructionScope(input.constructionScope);
      setProjectType(input.projectType);
      setCommercialType(input.commercialType);
      setBlockCount(input.blockCount ? String(input.blockCount) : "");
      setLandArea(input.landArea ? String(input.landArea) : "");
      setFootprintArea(input.footprintArea ? String(input.footprintArea) : "");
      setBasementFloorCount(input.basementFloorCount ? String(input.basementFloorCount) : "");
      setResidentialArea(input.residentialArea ? String(input.residentialArea) : "");
      setCommercialArea(input.commercialArea ? String(input.commercialArea) : "");
      setCommonArea(input.commonArea ? String(input.commonArea) : "");
      setRetainingWallArea(input.retainingWallArea ? String(input.retainingWallArea) : "");
      setPoolArea(input.poolArea ? String(input.poolArea) : "");
    }).catch((err) => {
      setError(err instanceof ApiError ? err.message : t("costEstimator.loadFailed"));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estimateId]);

  const totalAreaEntered =
    (Number(residentialArea) || 0) +
    (Number(commercialArea) || 0) +
    (Number(commonArea) || 0) +
    (Number(retainingWallArea) || 0) +
    (Number(poolArea) || 0);
  useEffect(() => {
    if (totalAreaEntered <= 0) {
      setResult(null);
      setError(null);
      setIsCalculating(false);
      return;
    }

    setIsCalculating(true);
    const requestId = ++requestIdRef.current;

    const timeoutId = setTimeout(async () => {
      try {
        const data = await authFetch<CostEstimateResult>(`/cost-estimator`, {
          method: "POST",
          body: JSON.stringify({
            city,
            constructionScope,
            projectType,
            commercialType,
            blockCount: Number(blockCount) || 0,
            landArea: Number(landArea) || 0,
            footprintArea: Number(footprintArea) || 0,
            basementFloorCount: Number(basementFloorCount) || 0,
            residentialArea: Number(residentialArea) || 0,
            commercialArea: Number(commercialArea) || 0,
            commonArea: Number(commonArea) || 0,
            retainingWallArea: Number(retainingWallArea) || 0,
            poolArea: Number(poolArea) || 0,
          }),
        });
        if (requestIdRef.current === requestId) {
          setResult(data);
          setError(null);
          setIsCalculating(false);
        }
      } catch (err) {
        if (requestIdRef.current === requestId) {
          setError(err instanceof ApiError ? err.message : t("costEstimator.submitFailed"));
          setIsCalculating(false);
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, DEBOUNCE_MS);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    city,
    constructionScope,
    projectType,
    commercialType,
    blockCount,
    landArea,
    footprintArea,
    basementFloorCount,
    residentialArea,
    commercialArea,
    commonArea,
    retainingWallArea,
    poolArea,
  ]);

  async function handleArchive() {
    if (projectName.trim().length < 2 || !result) {
      setSaveError(t("costEstimator.projectNameRequired"));
      return;
    }
    setSaveError(null);
    setIsSaving(true);
    const body = JSON.stringify({
      projectName,
      city,
      constructionScope,
      projectType,
      commercialType,
      blockCount: Number(blockCount) || 0,
      landArea: Number(landArea) || 0,
      footprintArea: Number(footprintArea) || 0,
      basementFloorCount: Number(basementFloorCount) || 0,
      residentialArea: Number(residentialArea) || 0,
      commercialArea: Number(commercialArea) || 0,
      commonArea: Number(commonArea) || 0,
      retainingWallArea: Number(retainingWallArea) || 0,
      poolArea: Number(poolArea) || 0,
    });
    try {
      if (estimateId) {
        await authFetch(`/cost-estimator/estimates/${estimateId}`, { method: "PUT", body });
      } else {
        await authFetch(`/cost-estimator/estimates`, { method: "POST", body });
      }
      router.push("/cost-estimator/arsiv");
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : t("costEstimator.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleShare() {
    if (!result) return;
    const text = [
      projectName || t("costEstimator.heading"),
      `${t("costEstimator.totalCostLabel")}: ${formatTl(result.totalCostMin)} – ${formatTl(result.totalCostMax)} ₺`,
      `${t("costEstimator.averageUnitPriceLabel")}: ${formatTl(result.averageUnitPrice)} ₺/m²`,
    ].join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: projectName || t("costEstimator.heading"), text });
      } catch {
        // kullanıcı paylaşımı iptal etti
      }
      return;
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  }

  const guard = useRoleGuard("COMPANY", t("costEstimator.roleGuard"));
  if (guard) return guard;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold text-silver-300">{t("costEstimator.heading")}</h1>
        <Link href="/cost-estimator/arsiv" className="print:hidden whitespace-nowrap text-sm text-silver-500 hover:text-gold-400">
          {t("costEstimator.archiveLink")}
        </Link>
      </div>
      <p className="mb-6 text-sm text-silver-500">{t("costEstimator.subheading")}</p>

      <div className="print:hidden space-y-4 rounded-xl border border-ink-700 bg-ink-900 p-6">
        <Field label={t("costEstimator.projectNameLabel")}>
          <input required value={projectName} onChange={(e) => setProjectName(e.target.value)} className={inputClass} />
        </Field>

        <Field label={t("costEstimator.cityLabel")}>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
            {TURKISH_PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("costEstimator.constructionScopeLabel")}>
          <select
            value={constructionScope}
            onChange={(e) => setConstructionScope(e.target.value as ConstructionScope)}
            className={selectClass}
          >
            <option value="ROUGH">{t("costEstimator.constructionScopeRough")}</option>
            <option value="FINISHING">{t("costEstimator.constructionScopeFinishing")}</option>
            <option value="BOTH">{t("costEstimator.constructionScopeBoth")}</option>
          </select>
        </Field>

        <Field label={t("costEstimator.projectTypeLabel")}>
          <select value={projectType} onChange={(e) => setProjectType(e.target.value as ProjectType)} className={selectClass}>
            <option value="APARTMENT">{t("costEstimator.projectTypeApartment")}</option>
            <option value="VILLA">{t("costEstimator.projectTypeVilla")}</option>
            <option value="DETACHED_HOUSE">{t("costEstimator.projectTypeDetachedHouse")}</option>
            <option value="COMMERCIAL">{t("costEstimator.projectTypeCommercial")}</option>
          </select>
        </Field>

        {projectType === "COMMERCIAL" && (
          <Field label={t("costEstimator.commercialTypeLabel")}>
            <select value={commercialType} onChange={(e) => setCommercialType(e.target.value as CommercialType)} className={selectClass}>
              <option value="SHOP">{t("costEstimator.commercialTypeShop")}</option>
              <option value="OFFICE">{t("costEstimator.commercialTypeOffice")}</option>
              <option value="WAREHOUSE">{t("costEstimator.commercialTypeWarehouse")}</option>
              <option value="FACTORY">{t("costEstimator.commercialTypeFactory")}</option>
              <option value="OTHER">{t("costEstimator.commercialTypeOther")}</option>
            </select>
          </Field>
        )}

        <AreaRow
          label={t("costEstimator.blockCountLabel")}
          value={blockCount}
          onChange={setBlockCount}
          cost={result?.blockCost}
          max={50}
        />
        <p className="-mt-2 text-xs text-silver-500">{t("costEstimator.blockCountNote")}</p>

        <AreaRow label={t("costEstimator.landAreaLabel")} value={landArea} onChange={setLandArea} cost={undefined} max={2_000_000} />
        <p className="-mt-2 text-xs text-silver-500">{t("costEstimator.landAreaNote")}</p>

        <AreaRow
          label={t("costEstimator.footprintAreaLabel")}
          value={footprintArea}
          onChange={setFootprintArea}
          cost={result?.excavationCost}
        />
        <p className="-mt-2 text-xs text-silver-500">{t("costEstimator.footprintAreaNote")}</p>
        {Number(footprintArea) > 0 && Number(landArea) > 0 && Number(footprintArea) > Number(landArea) && (
          <p className="-mt-2 text-xs text-amber-400">{t("costEstimator.footprintExceedsLandWarning")}</p>
        )}

        <AreaRow
          label={t("costEstimator.basementFloorCountLabel")}
          value={basementFloorCount}
          onChange={setBasementFloorCount}
          cost={undefined}
          max={10}
        />
        <p className="-mt-2 text-xs text-silver-500">{t("costEstimator.basementFloorCountNote")}</p>

        {totalAreaEntered <= 0 && <p className="text-xs text-silver-500">{t("costEstimator.buildingAreaRequiredNote")}</p>}

        <AreaRow
          label={t("costEstimator.residentialAreaLabel")}
          value={residentialArea}
          onChange={setResidentialArea}
          cost={result?.residentialCost}
        />
        <AreaRow
          label={t("costEstimator.commercialAreaLabel")}
          value={commercialArea}
          onChange={setCommercialArea}
          cost={result?.commercialCost}
        />
        <AreaRow label={t("costEstimator.commonAreaLabel")} value={commonArea} onChange={setCommonArea} cost={result?.commonAreaCost} />
        <AreaRow
          label={t("costEstimator.retainingWallAreaLabel")}
          value={retainingWallArea}
          onChange={setRetainingWallArea}
          cost={result?.retainingWallCost}
        />
        <AreaRow label={t("costEstimator.poolAreaLabel")} value={poolArea} onChange={setPoolArea} cost={result?.poolCost} />

        {isCalculating && <p className="text-xs text-silver-500">{t("costEstimator.calculatingNote")}</p>}
        <FormError error={error} />
      </div>

      {result && (
        <div className="mt-6 space-y-3 rounded-xl border border-gold-500/30 bg-gold-500/5 p-6 print:border-0 print:bg-white print:p-0">
          {quoteMode && (
            <div className="flex items-center justify-between gap-4 border-b border-ink-700 pb-4 print:border-black">
              <div className="flex items-center gap-3">
                {companyProfile?.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`${API_ORIGIN}${companyProfile.logoUrl}`}
                    alt=""
                    className="h-12 w-12 rounded-md bg-white object-contain print:bg-transparent"
                  />
                )}
                <div>
                  <p className="text-sm font-semibold text-silver-200 print:text-black">{companyProfile?.companyName}</p>
                  {companyProfile?.address && (
                    <p className="text-xs text-silver-500 print:text-black">{companyProfile.address}</p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold tracking-wide text-gold-400 print:text-black">
                  {t("costEstimator.quoteDocumentTitle")}
                </p>
                <p className="text-xs text-silver-500 print:text-black">{new Date().toLocaleDateString("tr-TR")}</p>
              </div>
            </div>
          )}
          {quoteMode && customerName.trim() && (
            <p className="text-sm text-silver-300 print:text-black">
              {t("costEstimator.quotePreparedForLabel")}: <span className="font-medium">{customerName}</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-gold-400 print:text-black">{t("costEstimator.resultHeading")}</h2>
            <div className="print:hidden flex flex-wrap items-center gap-2">
              {shareCopied && <span className="text-xs text-gold-400">{t("costEstimator.shareCopied")}</span>}
              <label className="flex items-center gap-1.5 text-xs text-silver-400">
                <input
                  type="checkbox"
                  checked={quoteMode}
                  onChange={(e) => setQuoteMode(e.target.checked)}
                  className="accent-gold-500"
                />
                {t("costEstimator.quoteModeLabel")}
              </label>
              {quoteMode && (
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t("costEstimator.customerNameLabel")}
                  className="w-40 rounded-md border border-ink-700 bg-ink-900 px-2 py-1.5 text-xs text-silver-200 placeholder:text-silver-600"
                />
              )}
              <button
                type="button"
                onClick={handleShare}
                className="rounded-md border border-ink-700 px-3 py-1.5 text-sm font-medium text-silver-300 hover:border-gold-500 hover:text-gold-400"
              >
                {t("costEstimator.shareButton")}
              </button>
              <button
                type="button"
                onClick={handleArchive}
                disabled={isSaving}
                className="rounded-md border border-ink-700 px-3 py-1.5 text-sm font-medium text-silver-300 hover:border-gold-500 hover:text-gold-400 disabled:opacity-60"
              >
                {t("costEstimator.archiveButton")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md border border-ink-700 px-3 py-1.5 text-sm font-medium text-silver-300 hover:border-gold-500 hover:text-gold-400"
              >
                {t("costEstimator.printButton")}
              </button>
            </div>
          </div>
          <FormError error={saveError} />
          {projectName && <p className="text-sm font-medium text-silver-300 print:text-black">{projectName}</p>}

          <div className="space-y-1 border-b border-ink-700 pb-3">
            <h3 className="text-sm font-semibold text-silver-300 print:text-black">{t("costEstimator.enteredInfoHeading")}</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-silver-400 print:text-black">
              <span>{t("costEstimator.cityLabel")}</span>
              <span>{result.city}</span>
              <span>{t("costEstimator.constructionScopeLabel")}</span>
              <span>{t(`costEstimator.constructionScope${result.constructionScope === "ROUGH" ? "Rough" : result.constructionScope === "FINISHING" ? "Finishing" : "Both"}`)}</span>
              <span>{t("costEstimator.projectTypeLabel")}</span>
              <span>{t(PROJECT_TYPE_LABEL_KEYS[result.projectType])}</span>
              {result.projectType === "COMMERCIAL" && (
                <>
                  <span>{t("costEstimator.commercialTypeLabel")}</span>
                  <span>{t(COMMERCIAL_TYPE_LABEL_KEYS[result.commercialType])}</span>
                </>
              )}
              {result.blockCount > 0 && (
                <>
                  <span>{t("costEstimator.blockCountLabel")}</span>
                  <span>{result.blockCount}</span>
                </>
              )}
              {result.landArea > 0 && (
                <>
                  <span>{t("costEstimator.landAreaLabel")}</span>
                  <span>{formatTl(result.landArea)} m²</span>
                </>
              )}
              {result.footprintArea > 0 && (
                <>
                  <span>{t("costEstimator.footprintAreaLabel")}</span>
                  <span>{formatTl(result.footprintArea)} m²</span>
                </>
              )}
              {result.basementFloorCount > 0 && (
                <>
                  <span>{t("costEstimator.basementFloorCountLabel")}</span>
                  <span>{result.basementFloorCount}</span>
                </>
              )}
              {result.residentialArea > 0 && (
                <>
                  <span>{t("costEstimator.residentialAreaLabel")}</span>
                  <span>{formatTl(result.residentialArea)} m²</span>
                </>
              )}
              {result.commercialArea > 0 && (
                <>
                  <span>{t("costEstimator.commercialAreaLabel")}</span>
                  <span>{formatTl(result.commercialArea)} m²</span>
                </>
              )}
              {result.commonArea > 0 && (
                <>
                  <span>{t("costEstimator.commonAreaLabel")}</span>
                  <span>{formatTl(result.commonArea)} m²</span>
                </>
              )}
              {result.retainingWallArea > 0 && (
                <>
                  <span>{t("costEstimator.retainingWallAreaLabel")}</span>
                  <span>{formatTl(result.retainingWallArea)} m²</span>
                </>
              )}
              {result.poolArea > 0 && (
                <>
                  <span>{t("costEstimator.poolAreaLabel")}</span>
                  <span>{formatTl(result.poolArea)} m²</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.totalAreaLabel")}</span>
            <span className="font-semibold text-silver-200 print:text-black">{formatTl(result.totalArea)} m²</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.averageUnitPriceLabel")}</span>
            <span className="font-semibold text-silver-200 print:text-black">{formatTl(result.averageUnitPrice)} ₺/m²</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.totalCostLabel")}</span>
            <span className="text-xl font-bold text-gold-400 print:text-black">
              {formatTl(result.totalCostMin)} – {formatTl(result.totalCostMax)} ₺
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.laborMaterialShareLabel")}</span>
            <span className="font-semibold text-silver-200 print:text-black">
              {t("costEstimator.laborMaterialShareValue", {
                labor: result.laborSharePercent,
                material: result.materialSharePercent,
              })}
            </span>
          </div>

          {result.steelTons > 0 && (
            <div className="flex items-center justify-between border-t border-ink-700 pt-3">
              <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.steelEstimateLabel")}</span>
              <span className="font-semibold text-silver-200 print:text-black">
                {result.steelTons.toLocaleString("tr-TR")} ton · {formatTl(result.steelCost)} ₺
              </span>
            </div>
          )}
          {result.concreteVolume > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.concreteEstimateLabel")}</span>
              <span className="font-semibold text-silver-200 print:text-black">
                {result.concreteVolume.toLocaleString("tr-TR")} m³ · {formatTl(result.concreteCost)} ₺
              </span>
            </div>
          )}
          {result.excavationCost > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.excavationEstimateLabel")}</span>
              <span className="font-semibold text-silver-200 print:text-black">
                {result.excavationVolume.toLocaleString("tr-TR")} m³ · {formatTl(result.excavationCost)} ₺
              </span>
            </div>
          )}
          {result.landscapingCost > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.landscapingEstimateLabel")}</span>
              <span className="font-semibold text-silver-200 print:text-black">
                {result.openLandArea.toLocaleString("tr-TR")} m² · {formatTl(result.landscapingCost)} ₺
              </span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-ink-700 pt-3">
            <span className="text-sm text-silver-400 print:text-black">{t("costEstimator.inflationScenarioLabel")}</span>
            <span className="font-semibold text-silver-200 print:text-black">{formatTl(result.inflationScenarioCost)} ₺</span>
          </div>
          <p className="text-xs text-silver-500 print:text-black">{t("costEstimator.inflationScenarioNote")}</p>

          <p className="border-t border-ink-700 pt-3 text-xs text-silver-500 print:text-black">
            {result.usedLiveWageData
              ? t("costEstimator.liveDataNote", {
                  sampleSize: result.liveWageSampleSize,
                  average: result.liveWageAverage ?? 0,
                })
              : t("costEstimator.baselineNote")}
          </p>

          <p className="text-xs text-silver-600 print:text-black">{t("costEstimator.disclaimer")}</p>
        </div>
      )}
    </div>
  );
}

function AreaRow({
  label,
  value,
  onChange,
  cost,
  max = 500000,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  cost: number | undefined;
  max?: number;
}) {
  return (
    <div className="flex items-end gap-3">
      <div className="flex-1">
        <Field label={label}>
          <input
            type="number"
            min={0}
            max={max}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
            placeholder="0"
          />
        </Field>
      </div>
      <div className="w-32 shrink-0 pb-2 text-right text-sm font-medium text-silver-300">
        {cost !== undefined && cost > 0 ? `${formatTl(cost)} ₺` : ""}
      </div>
    </div>
  );
}
