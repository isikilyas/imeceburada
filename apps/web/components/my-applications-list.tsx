"use client";

import Link from "next/link";
import { ApplicationDto } from "@imeceburada/shared";
import { useLocale } from "@/lib/i18n/locale-context";
import { ListSkeleton } from "@/components/list-skeleton";

interface MyApplicationsListProps {
  applications?: ApplicationDto[];
  isLoading: boolean;
  browseHref: string;
  noApplicationsKey: string;
  browseLinkKey: string;
  wageSuffix: string;
}

/** Aday ve taşeron panellerinde tekrarlanan "başvurularım" liste bloğu. */
export function MyApplicationsList({
  applications,
  isLoading,
  browseHref,
  noApplicationsKey,
  browseLinkKey,
  wageSuffix,
}: MyApplicationsListProps) {
  const { t } = useLocale();

  return (
    <>
      {isLoading && <ListSkeleton count={3} />}
      {applications?.length === 0 && (
        <p className="text-silver-500">
          {t(noApplicationsKey)}{" "}
          <Link href={browseHref} className="text-gold-400 hover:underline">
            {t(browseLinkKey)}
          </Link>
        </p>
      )}

      <div className="space-y-3">
        {applications?.map((app) => (
          <div
            key={app.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-ink-800 bg-ink-900 p-4 hover:border-gold-500"
          >
            <Link href={`/jobs/${app.jobId}`} className="min-w-0 flex-1">
              <p className="truncate font-medium text-silver-200">{app.jobTitle}</p>
              <span className="text-sm text-silver-500">{t(`dashboard.applicationStatus.${app.status}`)}</span>
              {app.offeredWage != null && (
                <p className="mt-1 text-xs text-gold-400">
                  Firmanın teklifi: {app.offeredWage.toLocaleString("tr-TR")} {wageSuffix}
                </p>
              )}
            </Link>
            <Link href={`/messages/${app.id}`} className="shrink-0 text-sm text-gold-400 hover:underline">
              {t("nav.messages")}
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}
