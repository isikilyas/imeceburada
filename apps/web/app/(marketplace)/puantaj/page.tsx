"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ConstructionSiteDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass } from "@/components/form";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { ListSkeleton } from "@/components/list-skeleton";
import { Icon } from "@/components/icon";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function AttendanceSitesPage() {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: sites, isLoading } = useQuery({
    queryKey: ["attendance-sites"],
    queryFn: () => authFetch<ConstructionSiteDto[]>("/attendance/sites"),
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("İstanbul");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError(t("attendance.nameTooShort"));
      return;
    }
    setIsSubmitting(true);
    try {
      await authFetch("/attendance/sites", {
        method: "POST",
        body: JSON.stringify({ name, city, district: district || undefined, address: address || undefined }),
      });
      queryClient.invalidateQueries({ queryKey: ["attendance-sites"] });
      setName("");
      setAddress("");
      setShowForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("attendance.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-silver-300">{t("attendance.pageHeading")}</h1>
          <p className="mt-1 text-sm text-silver-500">{t("attendance.pageSubheading")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/puantaj/arsiv" className="whitespace-nowrap text-sm text-silver-500 hover:text-gold-400">
            {t("attendance.archiveLink")}
          </Link>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="whitespace-nowrap rounded-md bg-gold-500 px-3 py-2 text-sm font-medium text-ink-950 hover:bg-gold-400"
          >
            {t("attendance.newSiteButton")}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-lg border border-ink-800 bg-ink-900 p-4">
          <Field label={t("attendance.siteNameLabel")}>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <ProvinceDistrictSelect city={city} district={district} onCityChange={setCity} onDistrictChange={setDistrict} allowEmptyDistrict />
          <Field label={t("attendance.addressLabel")}>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
          </Field>
          <FormError error={error} />
          <div className="flex gap-3">
            <SubmitButton isSubmitting={isSubmitting} idleLabel={t("attendance.createSiteButton")} busyLabel={t("attendance.createSiteButton")} />
            <button type="button" onClick={() => setShowForm(false)} className="whitespace-nowrap text-sm text-silver-500 hover:text-silver-300">
              {t("attendance.cancelButton")}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {isLoading && <ListSkeleton />}
        {sites?.length === 0 && <p className="text-silver-500">{t("attendance.noSites")}</p>}
        {sites?.map((site) => (
          <Link
            key={site.id}
            href={`/puantaj/${site.id}`}
            className="flex items-center justify-between gap-4 rounded-lg border border-ink-800 bg-ink-900 p-4 hover:bg-ink-800"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500/10 ring-1 ring-inset ring-gold-500/20">
                <Icon name="fact_check" className="text-gold-400" />
              </span>
              <div>
                <p className="font-medium text-silver-200">{site.name}</p>
                <p className="text-xs text-silver-500">
                  {site.city}
                  {site.district ? ` / ${site.district}` : ""} ·{" "}
                  {t("attendance.workersCountLabel", { count: site._count?.workers ?? 0 })}
                </p>
              </div>
            </div>
            <Icon name="chevron_right" className="text-silver-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
