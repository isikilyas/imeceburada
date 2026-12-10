"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AttendanceStatus, AttendanceWorkerDetailDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { Field, inputClass, CurrencyInput } from "@/components/form";
import { ListSkeleton } from "@/components/list-skeleton";
import { MonthSwitcher, currentMonth } from "@/components/month-switcher";
import { useRoleGuard } from "@/lib/use-role-guard";

const STATUS_CYCLE: (AttendanceStatus | null)[] = [null, "PRESENT", "HALF_DAY", "ABSENT"];

const STATUS_CLASSES: Record<string, string> = {
  PRESENT: "border-green-500 bg-green-500/15 text-green-400",
  HALF_DAY: "border-gold-500 bg-gold-500/15 text-gold-400",
  ABSENT: "border-red-500 bg-red-500/15 text-red-400",
};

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
  const [advanceDate, setAdvanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [advanceNote, setAdvanceNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [hoursInput, setHoursInput] = useState("");

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  async function handleDayClick(day: number, currentStatus: AttendanceStatus | null) {
    const date = dayDateStr(month, day);
    const currentIndex = STATUS_CYCLE.indexOf(currentStatus);
    const next = STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length];
    if (next === null) {
      await authFetch(`/attendance/workers/${workerId}/entries/${date}`, { method: "DELETE" });
    } else {
      await authFetch(`/attendance/workers/${workerId}/entries/${date}`, {
        method: "PUT",
        body: JSON.stringify({ status: next }),
      });
    }
    queryClient.invalidateQueries({ queryKey });
  }

  function handleHourDayClick(day: number, currentHours: number | null) {
    setEditingDay((d) => (d === day ? null : day));
    setHoursInput(currentHours != null ? String(currentHours) : "");
  }

  async function handleSaveHours() {
    if (editingDay == null) return;
    const date = dayDateStr(month, editingDay);
    await authFetch(`/attendance/workers/${workerId}/entries/${date}`, {
      method: "PUT",
      body: JSON.stringify({ hours: Number(hoursInput) }),
    });
    setEditingDay(null);
    queryClient.invalidateQueries({ queryKey });
  }

  async function handleClearHourDay() {
    if (editingDay == null) return;
    const date = dayDateStr(month, editingDay);
    await authFetch(`/attendance/workers/${workerId}/entries/${date}`, { method: "DELETE" });
    setEditingDay(null);
    queryClient.invalidateQueries({ queryKey });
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
    if (!window.confirm(t("attendance.deleteAdvanceConfirm"))) return;
    await authFetch(`/attendance/advances/${advanceId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey });
  }

  function handleExportCsv() {
    if (!worker) return;
    const isHourly = worker.payUnit === "HOURLY";
    const statusLabel = (s: AttendanceStatus) =>
      s === "PRESENT"
        ? t("attendance.calendarLegendPresent")
        : s === "HALF_DAY"
          ? t("attendance.calendarLegendHalf")
          : t("attendance.calendarLegendAbsent");
    const lines: string[] = [];
    lines.push(["Tarih", isHourly ? "Saat" : "Durum", "Not"].map(toCsvField).join(","));
    worker.entries.forEach((e) => {
      const value = isHourly ? e.hours ?? "" : e.status ? statusLabel(e.status) : "";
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
      lines.push([t("attendance.presentDaysLabel"), worker.summary.presentDays].map(toCsvField).join(","));
      lines.push([t("attendance.halfDaysLabel"), worker.summary.halfDays].map(toCsvField).join(","));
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

  if (isLoading || !worker) return <ListSkeleton />;

  const isHourly = worker.payUnit === "HOURLY";
  const entryMap = new Map(worker.entries.map((e) => [e.date.slice(0, 10), e.status]));
  const hoursMap = new Map(worker.entries.map((e) => [e.date.slice(0, 10), e.hours ?? null]));
  const { firstDow, daysInMonth } = buildCalendar(month);
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/puantaj/${siteId}`} className="text-sm text-gold-400 hover:underline">
        {t("attendance.backToSiteLink")}
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-silver-300">{worker.fullName}</h1>
          {worker.tradeCategory && <p className="mt-1 text-sm text-silver-500">{worker.tradeCategory}</p>}
        </div>
        <MonthSwitcher month={month} onChange={setMonth} locale={locale} prevAriaLabel={t("attendance.monthPrevAria")} nextAriaLabel={t("attendance.monthNextAria")} />
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-silver-500">{isHourly ? t("attendance.enterHoursLabel") : t("attendance.calendarHint")}</p>
          {!isHourly && (
            <div className="flex gap-3 text-xs text-silver-500">
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full bg-green-400" />{t("attendance.calendarLegendPresent")}</span>
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full bg-gold-400" />{t("attendance.calendarLegendHalf")}</span>
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full bg-red-400" />{t("attendance.calendarLegendAbsent")}</span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} />;
            if (isHourly) {
              const hours = hoursMap.get(dayDateStr(month, day)) ?? null;
              const isEditing = editingDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleHourDayClick(day, hours)}
                  className={`aspect-square rounded-md border text-xs font-semibold transition ${
                    isEditing
                      ? "border-gold-500 bg-gold-500/20 text-gold-300"
                      : hours
                        ? "border-green-500 bg-green-500/15 text-green-400"
                        : "border-ink-700 bg-ink-800 text-silver-400 hover:border-gold-500/50"
                  }`}
                >
                  <span className="block">{day}</span>
                  {hours ? <span className="block text-[10px]">{hours}{t("attendance.hoursUnitSuffix")}</span> : null}
                </button>
              );
            }
            const status = entryMap.get(dayDateStr(month, day)) ?? null;
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleDayClick(day, status)}
                className={`aspect-square rounded-md border text-sm font-semibold transition ${
                  status ? STATUS_CLASSES[status] : "border-ink-700 bg-ink-800 text-silver-400 hover:border-gold-500/50"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
        {isHourly && editingDay != null && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-md border border-gold-500/30 bg-gold-500/10 p-3">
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
              className="rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400"
            >
              {t("attendance.saveButton")}
            </button>
            <button type="button" onClick={handleClearHourDay} className="text-sm text-silver-500 hover:text-red-400">
              {t("attendance.clearDayButton")}
            </button>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4">
        <h2 className="mb-3 text-lg font-semibold text-silver-300">{t("attendance.summaryHeading")}</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-md bg-ink-800 p-3">
            <p className="text-lg font-semibold text-silver-200">
              {isHourly ? worker.summary.totalHours : worker.summary.effectiveDays}
            </p>
            <p className="text-xs text-silver-500">{isHourly ? t("attendance.totalHoursLabel") : t("attendance.effectiveDaysLabel")}</p>
          </div>
          <div className="rounded-md bg-ink-800 p-3">
            <p className="text-lg font-semibold text-silver-200">
              {worker.summary.grossEntitlement != null ? `${worker.summary.grossEntitlement.toLocaleString("tr-TR")} ₺` : "—"}
            </p>
            <p className="text-xs text-silver-500">{t("attendance.grossEntitlementLabel")}</p>
          </div>
          <div className="rounded-md bg-ink-800 p-3">
            <p className="text-lg font-semibold text-gold-400">
              {worker.summary.netEntitlement != null ? `${worker.summary.netEntitlement.toLocaleString("tr-TR")} ₺` : "—"}
            </p>
            <p className="text-xs text-silver-500">{t("attendance.netEntitlementFinalLabel")}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2 rounded-md border border-gold-500/30 bg-gold-500/10 p-3 text-xs text-gold-200">
          <span>⚠️</span>
          <span>
            <strong className="block text-gold-300">{t("attendance.disclaimerTitle")}</strong>
            {t("attendance.disclaimerBody")}
          </span>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="mt-4 rounded-md border border-ink-700 px-3 py-2 text-sm text-silver-300 hover:border-gold-500/50 hover:text-gold-400"
        >
          {t("attendance.exportCsvButton")}
        </button>
      </div>

      <div className="rounded-lg border border-ink-800 bg-ink-900 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-silver-300">{t("attendance.advancesHeading")}</h2>
          <button
            type="button"
            onClick={() => setShowAdvanceForm((v) => !v)}
            className="whitespace-nowrap rounded-md bg-gold-500 px-3 py-1.5 text-sm font-medium text-ink-950 hover:bg-gold-400"
          >
            {t("attendance.addAdvanceButton")}
          </button>
        </div>

        {showAdvanceForm && (
          <form onSubmit={handleAddAdvance} className="mb-4 space-y-3 rounded-md border border-ink-800 p-3">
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
          {worker.advances.length === 0 && <p className="text-sm text-silver-500">{t("attendance.noAdvances")}</p>}
          {worker.advances.map((advance) => (
            <div key={advance.id} className="flex items-center justify-between gap-3 rounded-md bg-ink-800 px-3 py-2 text-sm">
              <div>
                <span className="font-medium text-silver-200">{advance.amount.toLocaleString("tr-TR")} ₺</span>
                <span className="ml-2 text-silver-500">{advance.date.slice(0, 10)}</span>
                {advance.note && <span className="ml-2 text-silver-500">· {advance.note}</span>}
              </div>
              <button onClick={() => handleDeleteAdvance(advance.id)} className="text-silver-500 hover:text-red-400">
                {t("attendance.deleteButton")}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
