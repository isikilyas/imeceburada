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
      { href: "/puantaj", icon: "fact_check", label: t("nav.attendance") },
      { href: "/dashboard/candidate", icon: "assignment", label: t("nav.dashboard") },
      { href: "/site-radar", icon: "map", label: t("nav.siteRadar") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
    ];
  } else if (user.role === "COMPANY") {
    links = [
      { href: "/dashboard/company/new", icon: "add_circle", label: t("home.quickAccessSearchCreateListing") },
      { href: "/puantaj", icon: "fact_check", label: t("nav.attendance") },
      { href: "/candidates", icon: "engineering", label: t("nav.candidates") },
      { href: "/subcontractors", icon: "apartment", label: t("nav.subcontractors") },
      { href: "/dashboard/company", icon: "assignment", label: t("nav.dashboard") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
      { href: "/material-index", icon: "trending_up", label: t("nav.materialIndex") },
      { href: "/cost-estimator", icon: "calculate", label: t("costEstimator.heading") },
    ];
  } else if (user.role === "SUPPLIER") {
    links = [
      { href: "/dashboard/supplier/new", icon: "add_circle", label: t("home.quickAccessSearchCreateListing") },
      { href: "/dashboard/supplier", icon: "assignment", label: t("nav.dashboard") },
      { href: "/material-index", icon: "show_chart", label: t("nav.materialIndex") },
    ];
  } else if (user.role === "SUBCONTRACTOR") {
    links = [
      { href: "/jobs", icon: "work_outline", label: t("home.quickAccessSubcontractorJobs") },
      { href: "/puantaj", icon: "fact_check", label: t("nav.attendance") },
      { href: "/dashboard/subcontractor", icon: "assignment", label: t("nav.dashboard") },
      { href: "/equipment", icon: "construction", label: t("home.moduleEquipmentTitle") },
      { href: "/wage-index", icon: "show_chart", label: t("nav.wageIndex") },
      { href: "/material-index", icon: "trending_up", label: t("nav.materialIndex") },
    ];
  } else if (user.role === "ADMIN") {
    links = [{ href: "/account", icon: "settings", label: t("nav.accountPanel") }];
  }

  if (links.length === 0) return null;

  // Not: "/jobs", "/candidates", "/subcontractors" buradan bilerek
  // çıkarıldı — bu hedefler zaten yukarıda ilgili rollerin KENDİ
  // listesinde doğru şekilde var; herkese eklenirse rolle alakasız kartlar
  // (ör. COMPANY'ye "ilana başvur" kartı) çıkıyordu.
  const extraLinks: QuickLink[] = [
    ...(user.role === "CANDIDATE"
      ? [{ href: "/account", icon: "campaign", label: t("home.quickAccessPostCandidateAd") }]
      : []),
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
            {gridLinks.map((l) => {
              // Puantaj kartı, diğerlerinden bilerek farklı (yeşil, "YENİ"
              // rozetli) görünür — kullanıcı talebi: ana ekranda ilk bakışta
              // fark edilsin.
              const isAttendance = l.href === "/puantaj";
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={
                    isAttendance
                      ? "group relative flex flex-col items-center gap-2 rounded-xl border-2 border-emerald-500/60 bg-emerald-500/10 px-4 py-5 text-center shadow-[0_0_0_4px_rgba(16,185,129,0.08)] transition hover:-translate-y-1 hover:bg-emerald-500/15"
                      : "gradient-border group flex flex-col items-center gap-2 rounded-xl bg-ink-900 px-4 py-5 text-center shadow-sm transition hover:-translate-y-1 hover:bg-ink-800"
                  }
                >
                  {isAttendance && (
                    <span className="absolute -top-2.5 right-3 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-950">
                      {t("home.quickAccessNewBadge")}
                    </span>
                  )}
                  <span
                    className={
                      isAttendance
                        ? "flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-inset ring-emerald-500/40 transition group-hover:scale-110"
                        : "flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500/10 ring-1 ring-inset ring-gold-500/20 transition group-hover:scale-110"
                    }
                  >
                    <Icon name={l.icon} className={isAttendance ? "text-emerald-400" : "text-gold-400"} />
                  </span>
                  <span className={isAttendance ? "text-sm font-bold text-emerald-300" : "text-sm font-medium text-silver-200"}>
                    {l.label}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
