"use client";

import { useQuery } from "@tanstack/react-query";
import { ApplicationDto, CandidateProfileDto } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { WageScaleCard } from "@/components/wage-scale-card";
import { ProfileLinkCard } from "@/components/profile-link-card";
import { MyApplicationsList } from "@/components/my-applications-list";
import { useRoleGuard } from "@/lib/use-role-guard";

export default function CandidateDashboardPage() {
  const { user, authFetch } = useAuth();
  const { t } = useLocale();

  const { data: applications, isLoading } = useQuery({
    queryKey: ["my-applications"],
    queryFn: () => authFetch<ApplicationDto[]>("/applications/mine"),
    enabled: user?.role === "CANDIDATE",
  });

  const { data: profile } = useQuery({
    queryKey: ["my-candidate-profile"],
    queryFn: () => authFetch<CandidateProfileDto & { role: string }>("/users/me/profile"),
    enabled: user?.role === "CANDIDATE",
  });

  const guard = useRoleGuard("CANDIDATE", t("dashboard.candidate.roleGuard"));
  if (guard) return guard;

  return (
    <div className="space-y-10">
      {profile?.primaryTradeCategory && profile.city && (
        <WageScaleCard
          tradeCategory={profile.primaryTradeCategory}
          city={profile.city}
          district={profile.district}
        />
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section>
          <h1 className="mb-6 text-2xl font-semibold text-silver-300">{t("dashboard.candidate.applicationsHeading")}</h1>
          <MyApplicationsList
            applications={applications}
            isLoading={isLoading}
            browseHref="/jobs"
            noApplicationsKey="dashboard.candidate.noApplications"
            browseLinkKey="dashboard.candidate.browseJobsLink"
            wageSuffix="₺/ay"
          />
        </section>

        <ProfileLinkCard headingKey="dashboard.candidate.profileHeading" />
      </div>
    </div>
  );
}