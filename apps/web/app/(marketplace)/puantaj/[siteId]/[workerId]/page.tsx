"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AttendanceDayCount, AttendanceWorkerDetailDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, CurrencyInput } from "@/components/form";
import { FormError } from "@/components/form-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { MonthSwitcher, currentMonth } from "@/components/month-switcher";
import { useRoleGuard } from "@/lib/use-role-guard";

const DAY_COUNT_OPTIONS: AttendanceDayCount[] = [0, 0.5, 1, 1.5, 2];

const DAY_COUNT_CLASSES: Record<AttendanceDayCount, string> = {
  0: "border-red-500 bg-red-500/15 text-red-400",
  0.5: "border-gold-500 bg-gold-500/15 text-gold-400",
  1: "border-green-500 bg-green-500/15 text-green-400",
  1.5: "border-blue-500 bg-blue-500/15 text-blue-400",
  2: "border-purple-500 bg-purple-500/15 text-purple-400",
};

const DAY_COUNT_DOT_CLASSES: Record<AttendanceDayCount, string> = {
  0: "bg-red-400",
  0.5: "bg-gold-400",
  1: "bg-green-400",
  1.5: "bg-blue-400",
  2: "bg-purple-400",
};

function dayCountLabelKey(value: AttendanceDayCount): string {
  return (
    {
      0: "attendance.calendarLegendAbsent",
      0.5: "attendance.calendarLegendHalf",
      1: "attendance.calendarLegendFull",
      1.5: "attendance.calendarLegendOneHalf",
      2: "attendance.calendarLegendDouble",
    } as const
  )[value];
}

function formatDayCount(value: number): string {
  return value.toLocaleString("tr-TR");
}

function buildCalendar(month: string) {
  const [y, m] = month.split("-").map(Number);
  const firstDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { firstDow, daysInMonth };
}

function dayDateStr(month: string, day: number) {
  const [y, m] = month.split("-");
  return `${y}-${m}-${String(day).padStart(2, "0")}`;
}

/// `toISOString().slice(0,10)` UTC'yi baz alır — TR saatiyle (UTC+3) 00:00-02:59
/// arasında bir gün öncesini döner. Yerel takvim gününü doğru almak için kullanılır.
function localDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toCsvField(value: string | number) {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export default function WorkerAttendancePage() {
  const { siteId, workerId } = useParams<{ siteId: string; workerId: string }>();
  const { authFetch } = useAuth();
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();

  const [month, setMonth] = useState(currentMonth());
  const queryKey = ["attendance-worker", workerId, month];

  const { data: worker, isLoading } = useQuery({
    queryKey,
    queryFn: () => authFetch<AttendanceWorkerDetailDto>(`/attendance/workers/${workerId}?month=${month}`),
  });

  const [showAdvanceForm, setShowAdvanceForm] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceDate, setAdvanceDate] = useState(() => localDateString(new Date()));
  const [advanceNote, setAdvanceNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [hoursInput, setHoursInput] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isDayActionPending, setIsDayActionPending] = useState(false);
  const [deletingAdvanceId, setDeletingAdvanceId] = useState<string | null>(null);

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  function handleDayTap(day: number, currentHours: number | null) {
    setEditingDay((d) => (d === day ? null : day));
    setHoursInput(currentHours != null ? String(currentHours) : "");
  }

  async function handleSelectDayCount(day: number, value: AttendanceDayCount) {
    if (isDayActionPending) return;
    setActionError(null);
    setIsDayActionPending(true);
    try {
      const date = dayDateStr(month, day);
      await authFetch(`/attendance/workers/${workerId}/entries/${date}`, {
        method: "PUT",
        body: JSON.stringify({ dayCount: value }),
      });
      setEditingDay(null);
      queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
    } finally {
      setIsDayActionPending(false);
    }
  }

  async function handleClearDay() {
    if (editingDay == null || isDayActionPending) return;
    setActionError(null);
    setIsDayActionPending(true);
    try {
      const date = dayDateStr(month, editingDay);
      await authFetch(`/attendance/workers/${workerId}/entries/${date}`, { method: "DELETE" });
      setEditingDay(null);
      queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
    } finally {
      setIsDayActionPending(false);
    }
  }

  async function handleSaveHours() {
    if (editingDay == null || isDayActionPending) return;
    setActionError(null);
    setIsDayActionPending(true);
    try {
      const date = dayDateStr(month, editingDay);
      await authFetch(`/attendance/workers/${workerId}/entries/${date}`, {
        method: "PUT",
        body: JSON.stringify({ hours: Number(hoursInput) }),
      });
      setEditingDay(null);
      queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
    } finally {
      setIsDayActionPending(false);
    }
  }

  async function handleAddAdvance(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await authFetch(`/attendance/workers/${workerId}/advances`, {
        method: "POST",
        body: JSON.stringify({ amount: Number(advanceAmount), date: advanceDate, note: advanceNote || undefined }),
      });
      queryClient.invalidateQueries({ queryKey });
      setAdvanceAmount("");
      setAdvanceNote("");
      setShowAdvanceForm(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteAdvance(advanceId: string) {
    if (deletingAdvanceId || !window.confirm(t("attendance.deleteAdvanceConfirm"))) return;
    setActionError(null);
    setDeletingAdvanceId(advanceId);
    try {
      await authFetch(`/attendance/advances/${advanceId}`, { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("attendance.actionFailed"));
    } finally {
      setDeletingAdvanceId(null);
    }
  }

  function handleExportCsv() {
    if (!worker) return;
    const isHourly = worker.payUnit === "HOURLY";
    const lines: string[] = [];
    lines.push(["Tarih", isHourly ? "Saat" : "Yevmiye", "Not"].map(toCsvField).join(","));
    worker.entries.forEach((e) => {
      const value = isHourly ? e.hours ?? "" : e.dayCount != null ? formatDayCount(e.dayCount) : "";
      lines.push([e.date.slice(0, 10), value, e.note ?? ""].map(toCsvField).join(","));
    });
    lines.push("");
    lines.push(["Avans Tarihi", "Tutar", "Not"].map(toCsvField).join(","));
    worker.advances.forEach((a) => {
      lines.push([a.date.slice(0, 10), a.amount, a.note ?? ""].map(toCsvField).join(","));
    });
    lines.push("");
    lines.push(["Özet", ""].map(toCsvField).join(","));
    if (isHourly) {
      lines.push([t("attendance.totalHoursLabel"), worker.summary.totalHours].map(toCsvField).join(","));
    } else {
      lines.push([t("attendance.workedDaysLabel"), worker.summary.workedDays].map(toCsvField).join(","));
      lines.push([t("attendance.absentDaysLabel"), worker.summary.absentDays].map(toCsvField).join(","));
    }
    lines.push([t("attendance.grossEntitlementLabel"), worker.summary.grossEntitlement ?? ""].map(toCsvField).join(","));
    lines.push([t("attendance.totalAdvancesLabel"), worker.summary.totalAdvances].map(toCsvField).join(","));
    lines.push([t("attendance.netEntitlementFinalLabel"), worker.summary.netEntitlement ?? ""].map(toCsvField).join(","));

    const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `puantaj-${worker.fullName.replace(/\s+/g, "-")}-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrint() {
    window.print();
  }

  async function handleShare() {
    if (!worker) return;
    const isHourly = worker.payUnit === "HOURLY";
    const lines = [
      `${worker.fullName} — ${worker.site.name}`,
      month,
      isHourly
        ? `${t("attendance.totalHoursLabel")}: ${worker.summary.totalHours}`
        : `${t("attendance.effectiveDaysLabel")}: ${worker.summary.effectiveDays}`,
      `${t("attendance.netEntitlementFinalLabel")}: ${
        worker.summary.netEntitlement != null ? `${worker.summary.netEntitlement.toLocaleString("tr-TR")} ₺` : "—"
      }`,
    ];
    const text = lines.join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: worker.fullName, text });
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

  if (isLoading || !worker) return <ListSkeleton />;

  const isHourly = worker.payUnit === "HOURLY";
  const dayCountMap = new Map(worker.entries.map((e) => [e.date.slice(0, 10), e.dayCount ?? null]));
  const hoursMap = new Map(worker.entries.map((e) => [e.date.slice(0, 10), e.hours ?? null]));
  const { firstDow, daysInMonth } = buildCalendar(month);
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/puantaj/${siteId}`} className="print:hidden text-sm text-gold-400 hover:underline">
        {t("attendance.backToSiteLink")}
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-silver-300 print:text-black">{worker.fullName}</h1>
          {worker.tradeCategory && <p className="mt-1 text-sm text-silver-500 print:text-black">{worker.tradeCategory}</p>}
        </div>
        <div className="print:hidden">
          <MonthSwitcher month={month} onChange={setMonth} locale={locale} prevAriaLabel={t("attendance.monthPrevAria")} nextAriaLabel={t("attendance.monthNextAria")} />
        </div>
        <p className="hidden text-sm text-black print:block">{month}</p>
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4 print:border-gray-300 print:bg-white">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-silver-500 print:text-black">{isHourly ? t("attendance.enterHoursLabel") : t("attendance.calendarHint")}</p>
          {!isHourly && (
            <div className="flex flex-wrap gap-3 text-xs text-silver-500 print:text-black">
              {DAY_COUNT_OPTIONS.map((value) => (
                <span key={value} className="flex items-center gap-1">
                  <i className={`inline-block h-2 w-2 rounded-full ${DAY_COUNT_DOT_CLASSES[value]}`} />
                  {t(dayCountLabelKey(value))}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} />;
            const isEditing = editingDay === day;
            if (isHourly) {
              const hours = hoursMap.get(dayDateStr(month, day)) ?? null;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayTap(day, hours)}
                  className={`aspect-square rounded-md border text-xs font-semibold transition print:text-black ${
                    isEditing
                      ? "border-gold-500 bg-gold-500/20 text-gold-300"
                      : hours
                        ? "border-green-500 bg-green-500/15 text-green-400"
                        : "border-ink-700 bg-ink-800 text-silver-400 hover:border-gold-500/50 print:border-gray-300 print:bg-white"
                  }`}
                >
                  <span className="block">{day}</span>
                  {hours ? <span className="block text-[10px]">{hours}{t("attendance.hoursUnitSuffix")}</span> : null}
                </button>
              );
            }
            const dayCount = dayCountMap.get(dayDateStr(month, day)) ?? null;
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleDayTap(day, null)}
                className={`aspect-square rounded-md border text-sm font-semibold transition print:text-black ${
                  isEditing
                    ? "border-gold-500 bg-gold-500/20 text-gold-300"
                    : dayCount != null
                      ? DAY_COUNT_CLASSES[dayCount as AttendanceDayCount]
                      : "border-ink-700 bg-ink-800 text-silver-400 hover:border-gold-500/50 print:border-gray-300 print:bg-white"
                }`}
              >
                <span className="block">{day}</span>
                {dayCount != null ? <span className="block text-[10px]">{formatDayCount(dayCount)}</span> : null}
              </button>
            );
          })}
        </div>
        {editingDay != null && isHourly && (
          <div className="print:hidden mt-3 flex flex-wrap items-center gap-3 rounded-md border border-gold-500/30 bg-gold-500/10 p-3">
            <span className="text-sm text-gold-200">
              {editingDay}. {t("attendance.enterHoursLabel")}
            </span>
            <input
              type="number"
              min={0}
              max={24}
              step={0.5}
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              className="w-24 rounded-md border border-ink-700 bg-ink-800 px-2 py-1 text-sm text-silver-200"
            />
            <button
              type="button"
              onClick={handleSaveHours}
              disabled={isDayActionPending}
              className="rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-50"
            >
              {t("attendance.saveButton")}
            </button>
            <button
              type="button"
              onClick={handleClearDay}
              disabled={isDayActionPending}
              className="text-sm text-silver-500 hover:text-red-400 disabled:opacity-50"
            >
              {t("attendance.clearDayButton")}
            </button>
          </div>
        )}
        {editingDay != null && !isHourly && (
          <div className="print:hidden mt-3 flex flex-wrap items-center gap-2 rounded-md border border-gold-500/30 bg-gold-500/10 p-3">
            <span className="mr-1 text-sm text-gold-200">{editingDay}.</span>
            {DAY_COUNT_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => handleSelectDayCount(editingDay, value)}
                disabled={isDayActionPending}
                className={`rounded-md border px-2.5 py-1.5 text-sm font-semibold transition ${DAY_COUNT_CLASSES[value]} hover:brightness-125 disabled:opacity-50`}
              >
                {formatDayCount(value)}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearDay}
              disabled={isDayActionPending}
              className="ml-1 text-sm text-silver-500 hover:text-red-400 disabled:opacity-50"
            >
              {t("attendance.clearDayButton")}
            </button>
          </div>
        )}
        <FormError error={actionError} />
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4 print:border-0 print:bg-white print:p-0">
        <h2 className="mb-3 text-lg font-semibold text-silver-300 print:text-black">{t("attendance.summaryHeading")}</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-md bg-ink-800 p-3 print:border print:border-gray-300 print:bg-white">
            <p className="text-lg font-semibold text-silver-200 print:text-black">
              {isHourly ? worker.summary.totalHours : worker.summary.effectiveDays}
            </p>
            <p className="text-xs text-silver-500 print:text-black">
              {isHourly ? t("attendance.totalHoursLabel") : t("attendance.effectiveDaysLabel")}
            </p>
          </div>
          <div className="rounded-md bg-ink-800 p-3 print:border print:border-gray-300 print:bg-white">
            <p className="text-lg font-semibold text-silver-200 print:text-black">
              {worker.summary.grossEntitlement != null ? `${worker.summary.grossEntitlement.toLocaleString("tr-TR")} ₺` : "—"}
            </p>
            <p className="text-xs text-silver-500 print:text-black">{t("attendance.grossEntitlementLabel")}</p>
          </div>
          <div className="rounded-md bg-ink-800 p-3 print:border print:border-gray-300 print:bg-white">
            <p className="text-lg font-semibold text-gold-400 print:text-black">
              {worker.summary.netEntitlement != null ? `${worker.summary.netEntitlement.toLocaleString("tr-TR")} ₺` : "—"}
            </p>
            <p className="text-xs text-silver-500 print:text-black">{t("attendance.netEntitlementFinalLabel")}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2 rounded-md border border-gold-500/30 bg-gold-500/10 p-3 text-xs text-gold-200 print:border-gray-300 print:text-black">
          <span>⚠️</span>
          <span>
            <strong className="block text-gold-300 print:text-black">{t("attendance.disclaimerTitle")}</strong>
            {t("attendance.disclaimerBody")}
          </span>
        </div>
        <div className="print:hidden mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-md border border-ink-700 px-3 py-2 text-sm text-silver-300 hover:border-gold-500/50 hover:text-gold-400"
          >
            {t("attendance.exportCsvButton")}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="rounded-md border border-ink-700 px-3 py-2 text-sm text-silver-300 hover:border-gold-500/50 hover:text-gold-400"
          >
            {t("attendance.printButton")}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="rounded-md border border-ink-700 px-3 py-2 text-sm text-silver-300 hover:border-gold-500/50 hover:text-gold-400"
          >
            {t("attendance.shareButton")}
          </button>
          {shareCopied && <span className="text-xs text-gold-400">{t("attendance.shareCopied")}</span>}
        </div>
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4 print:border-gray-300 print:bg-white">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-silver-300 print:text-black">{t("attendance.advancesHeading")}</h2>
          <button
            type="button"
            onClick={() => setShowAdvanceForm((v) => !v)}
            className="print:hidden whitespace-nowrap rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400"
          >
            {t("attendance.addAdvanceButton")}
          </button>
        </div>

        {showAdvanceForm && (
          <form onSubmit={handleAddAdvance} className="print:hidden mb-4 space-y-3 rounded-md border border-ink-800 p-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("attendance.advanceAmountLabel")}>
                <CurrencyInput value={advanceAmount} onChange={setAdvanceAmount} />
              </Field>
              <Field label={t("attendance.advanceDateLabel")}>
                <input type="date" required value={advanceDate} onChange={(e) => setAdvanceDate(e.target.value)} className={inputClass} />
              </Field>
            </div>
            <Field label={t("attendance.advanceNoteLabel")}>
              <input
                value={advanceNote}
                onChange={(e) => setAdvanceNote(e.target.value)}
                placeholder={t("attendance.advanceNotePlaceholder")}
                className={inputClass}
              />
            </Field>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-gold-500 px-4 py-2 text-sm font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-60"
              >
                {t("attendance.addAdvanceSubmit")}
              </button>
              <button type="button" onClick={() => setShowAdvanceForm(false)} className="text-sm text-silver-500 hover:text-silver-300">
                {t("attendance.cancelButton")}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {worker.advances.length === 0 && <p className="text-sm text-silver-500 print:text-black">{t("attendance.noAdvances")}</p>}
          {worker.advances.map((advance) => (
            <div
              key={advance.id}
              className="flex items-center justify-between gap-3 rounded-md bg-ink-800 px-3 py-2 text-sm print:border print:border-gray-300 print:bg-white"
            >
              <div>
                <span className="font-medium text-silver-200 print:text-black">{advance.amount.toLocaleString("tr-TR")} ₺</span>
                <span className="ml-2 text-silver-500 print:text-black">{advance.date.slice(0, 10)}</span>
                {advance.note && <span className="ml-2 text-silver-500 print:text-black">· {advance.note}</span>}
              </div>
              <button
                onClick={() => handleDeleteAdvance(advance.id)}
                disabled={deletingAdvanceId === advance.id}
                className="print:hidden text-silver-500 hover:text-red-400 disabled:opacity-50"
              >
                {t("attendance.deleteButton")}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
