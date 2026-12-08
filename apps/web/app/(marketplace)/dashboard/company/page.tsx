"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { JobPostingDto, LISTING_INTENTS } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { BetaBanner } from "@/components/beta-banner";
import { FormSkeleton } from "@/components/form-skeleton";
import { PortfolioSection } from "@/components/portfolio-section";

export default function CompanyDashboardPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: jobs } = useQuery({
    queryKey: ["my-jobs"],
    queryFn: () => authFetch<JobPostingDto[]>("/jobs/mine"),
    enabled: user?.role === "COMPANY",
  });

  async function handleClose(jobId: string) {
    if (!window.confirm(t("dashboard.company.closeConfirm"))) return;
    await authFetch(`/jobs/${jobId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
  }

  if (authLoading) return <FormSkeleton rows={5} />;
  if (user?.role !== "COMPANY") return <p className="text-silver-500">{t("dashboard.company.roleGuard")}</p>;

  return (
    <div className="space-y-10">
      <BetaBanner />
      <section>
        <h1 className="mb-4 text-2xl font-semibold text-silver-300">{t("dashboard.company.profileHeading")}</h1>
        <Link
          href="/account"
          className="block rounded-lg border border-ink-800 bg-ink-900 p-4 text-sm text-gold-400 hover:border-gold-500"
        >
          {t("accountPanel.goToAccountLink")}
        </Link>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-silver-300">{t("common.myListings")}</h2>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/dashboard/company/new" className="font-medium text-gold-400 hover:underline">
              + {t("dashboard.company.newJobHeading")}
            </Link>
            <Link href="/membership" className="text-gold-400 hover:underline">
              {t("dashboard.company.membershipStatusLink")}
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {jobs?.length === 0 && <p className="text-silver-500">{t("dashboard.company.noJobs")}</p>}
          {jobs?.map((job) => (
            <div key={job.id} className="rounded-lg border border-ink-800 bg-ink-900 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-silver-200">{job.title}</p>
                  <p className="text-xs text-silver-500">
                    {job.city}
                    {job.district ? ` / ${job.district}` : ""} ·{" "}
                    {job.status === "ACTIVE" ? t("dashboard.company.statusActive") : t("dashboard.company.statusClosed")}
                  </p>
                  <p className="mt-1 text-xs text-gold-400">
                    {LISTING_INTENTS.find((l) => l.value === job.listingType)?.label ?? job.listingType}
                  </p>
                </div>
                <div className="flex gap-2 text-sm">
                  <Link href={`/dashboard/company/jobs/${job.id}`} className="text-gold-400 hover:underline">
                    {t("dashboard.company.applicationsLink")}
                  </Link>
                  {job.status === "ACTIVE" && (
                    <button onClick={() => handleClose(job.id)} className="text-silver-500 hover:text-red-400">
                      {t("dashboard.company.closeButton")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <PortfolioSection maxItems={4} />
    </div>
  );
}
