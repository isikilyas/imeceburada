"use client";

import { useQuery } from "@tanstack/react-query";
import { ApplicationDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { PortfolioSection } from "@/components/portfolio-section";
import { ProfileLinkCard } from "@/components/profile-link-card";
import { MyApplicationsList } from "@/components/my-applications-list";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function SubcontractorDashboardPage() {
  const { user, authFetch } = useAuth();
  const { t } = useLocale();

  const { data: applications, isLoading } = useQuery({
    queryKey: ["my-applications"],
    queryFn: () => authFetch<ApplicationDto[]>("/applications/mine"),
    enabled: user?.role === "SUBCONTRACTOR",
  });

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
          browseHref="/jobs?listingType=SUBCONTRACTOR"
          noApplicationsKey="dashboard.subcontractor.noApplications"
          browseLinkKey="dashboard.subcontractor.browseJobsLink"
          wageSuffix="₺"
        />
      </section>

      <ProfileLinkCard headingKey="dashboard.subcontractor.profileHeading" />
    </div>

    <PortfolioSection maxItems={5} />
    </div>
  );
}
