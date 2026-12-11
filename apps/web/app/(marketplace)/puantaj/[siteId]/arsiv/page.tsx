"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AttendanceWorkerDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ListSkeleton } from "@/components/list-skeleton";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function SiteAttendanceArchivePage() {
  const { siteId } = useParams<{ siteId: string }>();
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: workers, isLoading } = useQuery({
    queryKey: ["attendance-site-workers", siteId, "archived"],
    queryFn: () => authFetch<AttendanceWorkerDto[]>(`/attendance/sites/${siteId}/workers?archived=true`),
  });

  const guard = useRoleGuard(["COMPANY", "SUBCONTRACTOR", "CANDIDATE"], t("attendance.roleGuard"));
  if (guard) return guard;

  async function handleRestore(workerId: string) {
    await authFetch(`/attendance/workers/${workerId}`, { method: "PATCH", body: JSON.stringify({ isArchived: false }) });
    queryClient.invalidateQueries({ queryKey: ["attendance-site-workers", siteId, "archived"] });
  }

  async function handleDelete(workerId: string) {
    if (!window.confirm(t("attendance.deleteWorkerConfirm"))) return;
    await authFetch(`/attendance/workers/${workerId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["attendance-site-workers", siteId, "archived"] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/puantaj/${siteId}`} className="text-sm text-gold-400 hover:underline">
        {t("attendance.backToSiteLink")}
      </Link>

      <h1 className="text-2xl font-semibold text-silver-300">{t("attendance.archivedWorkersHeading")}</h1>

      <div className="space-y-3">
        {isLoading && <ListSkeleton />}
        {workers?.length === 0 && <p className="text-silver-500">{t("attendance.noArchivedWorkers")}</p>}
        {workers?.map((worker) => (
          <div key={worker.id} className="flex items-center justify-between gap-4 rounded-lg border border-ink-800 bg-ink-900 p-4">
            <div>
              <p className="font-medium text-silver-200">{worker.fullName}</p>
              {worker.tradeCategory && <p className="text-xs text-silver-500">{worker.tradeCategory}</p>}
            </div>
            <div className="flex shrink-0 gap-3 text-sm">
              <button type="button" onClick={() => handleRestore(worker.id)} className="text-gold-400 hover:underline">
                {t("attendance.restoreButton")}
              </button>
              <button type="button" onClick={() => handleDelete(worker.id)} className="text-silver-500 hover:text-red-400">
                {t("attendance.deleteButton")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
