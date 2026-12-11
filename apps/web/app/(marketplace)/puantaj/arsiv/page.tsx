"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ConstructionSiteDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ListSkeleton } from "@/components/list-skeleton";
import { Icon } from "@/components/icon";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function AttendanceArchivePage() {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: sites, isLoading } = useQuery({
    queryKey: ["attendance-sites", "archived"],
    queryFn: () => authFetch<ConstructionSiteDto[]>("/attendance/sites?archived=true"),
  });

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  async function handleRestore(siteId: string) {
    await authFetch(`/attendance/sites/${siteId}`, { method: "PATCH", body: JSON.stringify({ isArchived: false }) });
    queryClient.invalidateQueries({ queryKey: ["attendance-sites"] });
  }

  async function handleDelete(siteId: string) {
    if (!window.confirm(t("attendance.deleteSiteConfirm"))) return;
    await authFetch(`/attendance/sites/${siteId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["attendance-sites"] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/puantaj" className="text-sm text-gold-400 hover:underline">
        {t("attendance.backToSitesLink")}
      </Link>

      <h1 className="text-2xl font-semibold text-silver-300">{t("attendance.archivedSitesHeading")}</h1>

      <div className="space-y-3">
        {isLoading && <ListSkeleton />}
        {sites?.length === 0 && <p className="text-silver-500">{t("attendance.noArchivedSites")}</p>}
        {sites?.map((site) => (
          <div key={site.id} className="flex items-center justify-between gap-4 rounded-lg border border-ink-800 bg-ink-900 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-800 ring-1 ring-inset ring-ink-700">
                <Icon name="fact_check" className="text-silver-500" />
              </span>
              <div>
                <p className="font-medium text-silver-200">{site.name}</p>
                <p className="text-xs text-silver-500">
                  {site.city}
                  {site.district ? ` / ${site.district}` : ""}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-3 text-sm">
              <button type="button" onClick={() => handleRestore(site.id)} className="text-gold-400 hover:underline">
                {t("attendance.restoreButton")}
              </button>
              <button type="button" onClick={() => handleDelete(site.id)} className="text-silver-500 hover:text-red-400">
                {t("attendance.deleteButton")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
