"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ConstructionSiteDetailDto, PayUnit } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, CurrencyInput } from "@/components/form";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { ListSkeleton } from "@/components/list-skeleton";
import { MonthSwitcher, currentMonth } from "@/components/month-switcher";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function SiteDetailPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const { authFetch } = useAuth();
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [month, setMonth] = useState(currentMonth());

  const { data: site, isLoading } = useQuery({
    queryKey: ["attendance-site", siteId, month],
    queryFn: () => authFetch<ConstructionSiteDetailDto>(`/attendance/sites/${siteId}?month=${month}`),
  });

  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [tradeCategory, setTradeCategory] = useState("");
  const [payUnit, setPayUnit] = useState<PayUnit>("DAILY");
  const [wageRate, setWageRate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isArchivingSite, setIsArchivingSite] = useState(false);
  const [archivingWorkerId, setArchivingWorkerId] = useState<string | null>(null);

  async function handleAddWorker(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError(t("attendance.nameTooShort"));
      return;
    }
    setIsSubmitting(true);
    try {
      await authFetch(`/attendance/sites/${siteId}/workers`, {
        method: "POST",
        body: JSON.stringify({
          fullName,
          tradeCategory: tradeCategory || undefined,
          payUnit,
          wageRate: wageRate ? Number(wageRate) : undefined,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["attendance-site", siteId, month] });
      setFullName("");
      setTradeCategory("");
      setPayUnit("DAILY");
      setWageRate("");
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("attendance.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleArchiveSite() {
    if (isArchivingSite || !window.confirm(t("attendance.archiveSiteConfirm"))) return;
    setActionError(null);
    setIsArchivingSite(true);
    try {
      await authFetch(`/attendance/sites/${siteId}`, { method: "PATCH", body: JSON.stringify({ isArchived: true }) });
      queryClient.invalidateQueries({ queryKey: ["attendance-sites"] });
      router.push("/puantaj");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
      setIsArchivingSite(false);
    }
  }

  async function handleArchiveWorker(workerId: string) {
    if (archivingWorkerId || !window.confirm(t("attendance.archiveWorkerConfirm"))) return;
    setActionError(null);
    setArchivingWorkerId(workerId);
    try {
      await authFetch(`/attendance/workers/${workerId}`, { method: "PATCH", body: JSON.stringify({ isArchived: true }) });
      queryClient.invalidateQueries({ queryKey: ["attendance-site", siteId, month] });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
    } finally {
      setArchivingWorkerId(null);
    }
  }

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  const siteTotal = site?.workers.reduce((sum, w) => sum + (w.summary.netEntitlement ?? 0), 0) ?? 0;
  const hasAnyWage = site?.workers.some((w) => w.summary.netEntitlement != null) ?? false;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/puantaj" className="text-sm text-gold-400 hover:underline">
        {t("attendance.backToSitesLink")}
      </Link>

      {isLoading && <ListSkeleton />}

      {site && (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-silver-300">{site.name}</h1>
              <p className="mt-1 text-sm text-silver-500">
                {site.city}
                {site.district ? ` / ${site.district}` : ""}
                {site.address ? ` · ${site.address}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={handleArchiveSite}
              disabled={isArchivingSite}
              className="whitespace-nowrap text-sm text-silver-500 hover:text-red-400 disabled:opacity-50"
            >
              {t("attendance.archiveSiteButton")}
            </button>
          </div>

          <FormError error={actionError} />

          <Link href={`/puantaj/${siteId}/arsiv`} className="text-sm text-silver-500 hover:text-gold-400">
            {t("attendance.archiveLink")}
          </Link>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-800 bg-ink-900 p-4">
            <div>
              <p className="text-sm text-silver-500">{t("attendance.siteTotalHeading")}</p>
              <p className="text-xl font-semibold text-gold-400">
                {hasAnyWage ? `${siteTotal.toLocaleString("tr-TR")} ₺` : t("attendance.wageNotSetBadge")}
              </p>
            </div>
            <MonthSwitcher month={month} onChange={setMonth} locale={locale} prevAriaLabel={t("attendance.monthPrevAria")} nextAriaLabel={t("attendance.monthNextAria")} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-silver-300">{t("attendance.pageHeading")}</h2>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="whitespace-nowrap rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400"
            >
              {t("attendance.addWorkerButton")}
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleAddWorker} className="space-y-4 rounded-lg border border-ink-800 bg-ink-900 p-4">
              <Field label={t("attendance.workerNameLabel")}>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t("attendance.workerNamePlaceholder")}
                  className={inputClass}
                />
              </Field>
              <Field label={t("attendance.tradeCategoryLabel")}>
                <input
                  value={tradeCategory}
                  onChange={(e) => setTradeCategory(e.target.value)}
                  placeholder={t("attendance.tradeCategoryPlaceholder")}
                  className={inputClass}
                />
              </Field>
              <Field label={t("attendance.payUnitLabel")}>
                <div className="flex gap-2">
                  {(["DAILY", "HOURLY"] as PayUnit[]).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setPayUnit(unit)}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition ${
                        payUnit === unit
                          ? "border-gold-500 bg-gold-500/15 text-gold-400"
                          : "border-ink-700 text-silver-400 hover:border-ink-600"
                      }`}
                    >
                      {t(unit === "DAILY" ? "attendance.payUnitDaily" : "attendance.payUnitHourly")}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t(payUnit === "HOURLY" ? "attendance.hourlyWageLabel" : "attendance.dailyWageLabel")}>
                <CurrencyInput value={wageRate} onChange={setWageRate} />
                <span className="text-xs text-silver-500">
                  {t(payUnit === "HOURLY" ? "attendance.hourlyWageHint" : "attendance.dailyWageHint")}
                </span>
              </Field>
              <FormError error={error} />
              <div className="flex gap-3">
                <SubmitButton isSubmitting={isSubmitting} idleLabel={t("attendance.addWorkerSubmit")} busyLabel={t("attendance.addWorkerSubmit")} />
                <button type="button" onClick={() => setShowForm(false)} className="whitespace-nowrap text-sm text-silver-500 hover:text-silver-300">
                  {t("attendance.cancelButton")}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {site.workers.length === 0 && <p className="text-silver-500">{t("attendance.noWorkers")}</p>}
            {site.workers.map((worker) => (
              <div key={worker.id} className="rounded-lg border border-ink-800 bg-ink-900 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-silver-200">{worker.fullName}</p>
                    {worker.tradeCategory && <p className="text-xs text-silver-500">{worker.tradeCategory}</p>}
                  </div>
                  <div className="flex gap-2 text-sm">
                    <Link href={`/puantaj/${siteId}/${worker.id}`} className="text-gold-400 hover:underline">
                      {t("attendance.viewAttendanceLink")}
                    </Link>
                    <button
                      onClick={() => handleArchiveWorker(worker.id)}
                      disabled={archivingWorkerId === worker.id}
                      className="text-silver-500 hover:text-red-400 disabled:opacity-50"
                    >
                      {t("attendance.archiveWorkerButton")}
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  {worker.payUnit === "HOURLY" ? (
                    <span className="rounded-full bg-ink-800 px-2.5 py-1 text-silver-300">
                      {t("attendance.totalHoursLabel")}: {worker.summary.totalHours}
                    </span>
                  ) : (
                    <>
                      <span className="rounded-full bg-ink-800 px-2.5 py-1 text-silver-300">
                        {t("attendance.effectiveDaysLabel")}: {worker.summary.effectiveDays}
                      </span>
                      <span className="rounded-full bg-ink-800 px-2.5 py-1 text-silver-300">
                        {t("attendance.workedDaysLabel")}: {worker.summary.workedDays}
                      </span>
                      <span className="rounded-full bg-ink-800 px-2.5 py-1 text-silver-300">
                        {t("attendance.absentDaysLabel")}: {worker.summary.absentDays}
                      </span>
                    </>
                  )}
                  <span className="ml-auto font-medium text-gold-400">
                    {worker.summary.netEntitlement != null
                      ? `${worker.summary.netEntitlement.toLocaleString("tr-TR")} ₺`
                      : t("attendance.wageNotSetBadge")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
