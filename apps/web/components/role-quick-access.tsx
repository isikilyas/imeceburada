"use client";

import Link from "next/link";
import { UserRole } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { Icon } from "@/components/icon";

interface QuickLink {
  href: string;
  icon: string;
  label: string;
}

/** Burada "hesap türü ne" gösteriliyor — kayıt formundaki hedef-odaklı
 * ifadeler ("İş Arıyorum" vb.) burada anlamsız kaçtığı için sade tutuluyor. */
const ROLE_LABELS: Record<UserRole, string> = {
  CANDIDATE: "Bireysel",
  COMPANY: "Firma",
  SUPPLIER: "Tedarikçi",
  SUBCONTRACTOR: "Taşeron",
  ADMIN: "Yönetici",
};

/**
 * Giriş yapmış kullanıcıya, rolüne göre en çok ihtiyaç duyacağı sayfalara
 * tek tıkla ulaşım sağlayan kısayol kartları — ana sayfanın en üstünde.
 * Misafir kullanıcıya hiçbir şey göstermez (ana sayfanın pazarlama içeriği
 * onlar için değişmeden kalır).
 */
export function RoleQuickAccess() {
  const { user } = useAuth();
  const { t } = useLocale();

  if (!user) return null;

  let links: QuickLink[] = [];
  if (user.role === "CANDIDATE") {
    links = [
      { href: "/jobs", icon: "work_outline", label: t("home.moduleJobsTitle") },
      { href: "/dashboard/candidate", icon: "assignment", label: t("nav.dashboard") },
      { href: "/site-radar", icon: "map", label: t("nav.siteRadar") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
    ];
  } else if (user.role === "COMPANY") {
    links = [
      { href: "/candidates", icon: "engineering", label: t("nav.candidates") },
      { href: "/subcontractors", icon: "apartment", label: t("nav.subcontractors") },
      { href: "/dashboard/company", icon: "assignment", label: t("nav.dashboard") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
      { href: "/material-index", icon: "trending_up", label: t("nav.materialIndex") },
      { href: "/cost-estimator", icon: "calculate", label: t("costEstimator.heading") },
    ];
  } else if (user.role === "SUPPLIER") {
    links = [
      { href: "/dashboard/supplier", icon: "assignment", label: t("nav.dashboard") },
      { href: "/material-index", icon: "show_chart", label: t("nav.materialIndex") },
      { href: "/membership", icon: "credit_card", label: t("nav.membership") },
    ];
  } else if (user.role === "SUBCONTRACTOR") {
    links = [
      { href: "/jobs?listingType=SUBCONTRACTOR", icon: "work_outline", label: t("home.quickAccessSubcontractorJobs") },
      { href: "/dashboard/subcontractor", icon: "assignment", label: t("nav.dashboard") },
      { href: "/equipment", icon: "construction", label: t("home.moduleEquipmentTitle") },
      { href: "/membership", icon: "credit_card", label: t("nav.membership") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
      { href: "/material-index", icon: "trending_up", label: t("nav.materialIndex") },
    ];
  } else if (user.role === "ADMIN") {
    links = [{ href: "/account", icon: "settings", label: t("nav.accountPanel") }];
  }

  if (links.length === 0) return null;

  const dashboardHref =
    user.role === "CANDIDATE"
      ? "/dashboard/candidate"
      : user.role === "COMPANY"
        ? "/dashboard/company"
        : user.role === "SUPPLIER"
          ? "/dashboard/supplier"
          : user.role === "SUBCONTRACTOR"
            ? "/dashboard/subcontractor"
            : "/account";

  const extraLinks: QuickLink[] = [
    {
      // Firma hesabında bu kart "Panelim" kartıyla aynı adrese (dashboardHref)
      // gidince aşağıdaki dedup mantığı tarafından sessizce elenip hiç
      // görünmüyordu — ilanı daima #yeni-ilan çapasına yönlendirerek ayrı
      // bir hedef veriyoruz, böylece ikisi de görünür ve tıklanınca doğrudan
      // "Yeni İlan Aç" formuna iniyor.
      href: user.role === "COMPANY" ? `${dashboardHref}#yeni-ilan` : dashboardHref,
      icon: user.role === "COMPANY" ? "post_add" : "edit_note",
      label: user.role === "CANDIDATE" ? t("dashboard.candidate.applicationsHeading") : t("home.quickAccessSearchCreateListing"),
    },
    ...(user.role === "CANDIDATE"
      ? [{ href: "/account", icon: "campaign", label: t("home.quickAccessPostCandidateAd") }]
      : []),
    {
      href: "/jobs",
      icon: "work_outline",
      label: user.role === "CANDIDATE" ? t("home.quickAccessSearchJobs") : t("home.quickAccessSearchJobsBrowse"),
    },
    { href: "/candidates", icon: "engineering", label: t("home.quickAccessSearchCandidates") },
    { href: "/subcontractors", icon: "apartment", label: t("home.quickAccessSearchSubcontractors") },
    { href: "/equipment", icon: "construction", label: t("home.quickAccessSearchEquipment") },
    { href: "/material-listings", icon: "inventory_2", label: t("home.quickAccessSearchMaterials") },
    { href: "/site-radar/new", icon: "bolt", label: t("home.quickAccessPostSiteRequest") },
  ];

  // Rol kısayollarında zaten olan hedefleri tekrar etme.
  const linkHrefs = new Set(links.map((l) => l.href));
  const gridLinks = [...links, ...extraLinks.filter((l) => !linkHrefs.has(l.href))];

  return (
    <section className="px-4 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 text-sm font-semibold text-gold-400">
          <Icon name="person" className="text-base" />
          {ROLE_LABELS[user.role]} {t("home.membershipTypeSuffix")}
        </div>
        <p className="mb-3 text-lg font-semibold text-silver-200 sm:text-xl">{t("home.quickAccessHeading")}</p>
        {gridLinks.length > 0 && (
          <div className={`grid grid-cols-2 gap-3 ${gridLinks.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-1"}`}>
            {gridLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="gradient-border group flex flex-col items-center gap-2 rounded-xl bg-ink-900 px-4 py-5 text-center shadow-sm transition hover:-translate-y-1 hover:bg-ink-800"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500/10 ring-1 ring-inset ring-gold-500/20 transition group-hover:scale-110">
                  <Icon name={l.icon} className="text-gold-400" />
                </span>
                <span className="text-sm font-medium text-silver-200">{l.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
