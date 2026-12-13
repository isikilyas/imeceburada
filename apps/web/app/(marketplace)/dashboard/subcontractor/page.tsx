"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApplicationDto, JobPostingDto, LISTING_INTENTS } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ListSkeleton } from "@/components/list-skeleton";
import { MyListingCard } from "@/components/my-listing-card";
import { PortfolioSection } from "@/components/portfolio-section";
import { ProfileLinkCard } from "@/components/profile-link-card";
import { MyApplicationsList } from "@/components/my-applications-list";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function SubcontractorDashboardPage() {
  const { user, authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const { data: applications, isLoading } = useQuery({
    queryKey: ["my-applications"],
    queryFn: () => authFetch<ApplicationDto[]>("/applications/mine"),
    enabled: user?.role === "SUBCONTRACTOR",
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["my-jobs"],
    queryFn: () => authFetch<JobPostingDto[]>("/jobs/mine"),
    enabled: user?.role === "SUBCONTRACTOR",
  });

  async function handleCloseJob(jobId: string) {
    if (!window.confirm(t("dashboard.company.closeConfirm"))) return;
    await authFetch(`/jobs/${jobId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
  }

  const guard = useRoleGuard("SUBCONTRACTOR", t("dashboard.subcontractor.roleGuard"));
  if (guard) return guard;

  return (
    <div className="space-y-10">
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      <section>
        <h1 className="mb-6 text-2xl font-semibold text-silver-300">
          {t("dashboard.subcontractor.applicationsHeading")}
        </h1>
        <MyApplicationsList
          applications={applications}
          isLoading={isLoading}
          browseHref="/jobs"
          noApplicationsKey="dashboard.subcontractor.noApplications"
          browseLinkKey="dashboard.subcontractor.browseJobsLink"
          wageSuffix="₺"
        />
      </section>

      <ProfileLinkCard headingKey="dashboard.subcontractor.profileHeading" />
    </div>

    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-silver-300">{t("dashboard.subcontractor.myJobsHeading")}</h2>
        <Link href="/dashboard/subcontractor/jobs/new" className="text-sm font-medium text-gold-400 hover:underline">
          + {t("dashboard.subcontractor.newJobHeading")}
        </Link>
      </div>
      <div className="space-y-3">
        {jobsLoading && <ListSkeleton />}
        {jobs?.length === 0 && <p className="text-silver-500">{t("dashboard.subcontractor.noJobs")}</p>}
        {jobs?.map((job) => (
          <MyListingCard
            key={job.id}
            title={job.title}
            metaLine={`${job.city}${job.district ? ` / ${job.district}` : ""} · ${
              job.status === "ACTIVE" ? t("dashboard.company.statusActive") : t("dashboard.company.statusClosed")
            }`}
            tagLine={LISTING_INTENTS.find((l) => l.value === job.listingType)?.label ?? job.listingType}
            actions={
              <>
                <Link href={`/dashboard/subcontractor/jobs/${job.id}`} className="text-gold-400 hover:underline">
                  {t("dashboard.company.applicationsLink")}
                </Link>
                {job.status === "ACTIVE" && (
                  <button onClick={() => handleCloseJob(job.id)} className="text-silver-500 hover:text-red-400">
                    {t("dashboard.company.closeButton")}
                  </button>
                )}
              </>
            }
          />
        ))}
      </div>
    </section>

    <PortfolioSection maxItems={5} />
    </div>
  );
}
