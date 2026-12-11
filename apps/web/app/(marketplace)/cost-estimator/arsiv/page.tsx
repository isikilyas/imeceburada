"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CostEstimateRecordDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { FormError } from "@/components/form-error";
import { ListSkeleton } from "@/components/list-skeleton";
import { useRoleGuard } from "@/lib/use-role-guard";

function formatTl(value: number) {
  return Math.round(value).toLocaleString("tr-TR");
}

export default function CostEstimateArchivePage() {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: estimates, isLoading } = useQuery({
    queryKey: ["cost-estimates"],
    queryFn: () => authFetch<CostEstimateRecordDto[]>("/cost-estimator/estimates"),
  });

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const guard = useRoleGuard("COMPANY", t("costEstimator.roleGuard"));
  if (guard) return guard;

  async function handleDelete(id: string) {
    if (deletingId || !window.confirm(t("costEstimator.deleteEstimateConfirm"))) return;
    setActionError(null);
    setDeletingId(id);
    try {
      await authFetch(`/cost-estimator/estimates/${id}`, { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey: ["cost-estimates"] });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("costEstimator.saveFailed"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/cost-estimator" className="text-sm text-gold-400 hover:underline">
        {t("costEstimator.backToCostEstimatorLink")}
      </Link>

      <h1 className="text-2xl font-semibold text-silver-300">{t("costEstimator.archivedHeading")}</h1>

      <FormError error={actionError} />

      <div className="space-y-3">
        {isLoading && <ListSkeleton />}
        {estimates?.length === 0 && <p className="text-silver-500">{t("costEstimator.noArchivedEstimates")}</p>}
        {estimates?.map((estimate) => (
          <div key={estimate.id} className="flex items-center justify-between gap-4 rounded-lg border border-ink-800 bg-ink-900 p-4">
            <Link href={`/cost-estimator?estimateId=${estimate.id}`} className="flex-1">
              <p className="font-medium text-silver-200">{estimate.projectName}</p>
              <p className="text-xs text-silver-500">
                {new Date(estimate.createdAt).toLocaleDateString("tr-TR")} ·{" "}
                {formatTl(estimate.result.totalCostMin)} – {formatTl(estimate.result.totalCostMax)} ₺
              </p>
            </Link>
            <button
              type="button"
              onClick={() => handleDelete(estimate.id)}
              disabled={deletingId === estimate.id}
              className="text-sm text-silver-500 hover:text-red-400 disabled:opacity-50"
            >
              {t("costEstimator.deleteButton")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
