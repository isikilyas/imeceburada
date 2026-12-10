"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Icon } from "@/components/icon";
import Image from "next/image";

/**
 * Header'da `backdrop-blur` var — bu, içindeki `position: fixed` elemanların
 * (dropdown kapatma katmanı gibi) artık tüm ekrana değil, sadece header'ın
 * kendi kutusuna göre konumlanmasına sebep oluyor (CSS: backdrop-filter,
 * fixed elemanlar için yeni bir "containing block" oluşturur). Bu yüzden
 * dropdown'ları "fixed inset-0" katmanıyla değil, dışarı tıklamayı dinleyen
 * bu hook ile kapatıyoruz.
 */
function useCloseOnOutsideClick<T extends HTMLElement>(open: boolean, onClose: () => void, extraRef?: React.RefObject<HTMLElement>) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (ref.current?.contains(target)) return;
      if (extraRef?.current?.contains(target)) return;
      onClose();
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, onClose, extraRef]);
  return ref;
}

export function Header() {
  const { user, isLoading, logout } = useAuth();
  const { t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardHref =
    user?.role === "COMPANY"
      ? "/dashboard/company"
      : user?.role === "CANDIDATE"
        ? "/dashboard/candidate"
        : user?.role === "SUPPLIER"
          ? "/dashboard/supplier"
          : user?.role === "SUBCONTRACTOR"
            ? "/dashboard/subcontractor"
            : null;

  const linkClass = "whitespace-nowrap hover:text-gold-400";
  // Diğer nav linklerinden bilerek ayrı: yeşil rozet görünümü, kalın yazı,
  // ikon — kullanıcı girişte ilk bakışta fark etsin diye (talep üzerine).
  // `!` önekleri mobil menüdeki üst seviye "[&>a]:..." kurallarını (block/
  // rounded-md/padding) ezmek için — bu link o kurallardan bağımsız kalmalı.
  const attendanceLinkClass =
    "!flex !items-center gap-1.5 whitespace-nowrap !rounded-full bg-emerald-500/15 !px-3 !py-1.5 !my-0.5 font-bold text-emerald-400 ring-1 ring-inset ring-emerald-500/40 transition hover:!bg-emerald-500/25 hover:text-emerald-300";
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useCloseOnOutsideClick<HTMLDivElement>(accountOpen, () => setAccountOpen(false));
  const mobileToggleRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useCloseOnOutsideClick<HTMLElement>(menuOpen, () => setMenuOpen(false), mobileToggleRef);

  // Puantaj Defteri hem ekip çalıştıran rollerde (COMPANY/SUBCONTRACTOR) hem de
  // kendi çalıştığı günleri/saatleri tutmak isteyen bireysel kullanıcılarda
  // (CANDIDATE) anlamlı — alt menüye gömülmeden, gezinmenin en başında gösterilir.
  const showAttendance = user?.role === "COMPANY" || user?.role === "SUBCONTRACTOR" || user?.role === "CANDIDATE";

  const primaryLinks = (
    <>
      {showAttendance && (
        <Link href="/puantaj" className={attendanceLinkClass} onClick={() => setMenuOpen(false)}>
          <Icon name="fact_check" className="text-base" />
          {t("nav.attendance")}
        </Link>
      )}
      <Link href="/listings" className={linkClass} onClick={() => setMenuOpen(false)}>
        {t("nav.listings")}
      </Link>
      <Link href="/wage-index" className={linkClass} onClick={() => setMenuOpen(false)}>
        {t("nav.wageIndex")}
      </Link>
      <Link href="/material-index" className={linkClass} onClick={() => setMenuOpen(false)}>
        {t("nav.materialIndex")}
      </Link>
      <Link href="/site-radar" className={linkClass} onClick={() => setMenuOpen(false)}>
        {t("nav.siteRadar")}
      </Link>
    </>
  );

  // Panelim (dashboard) en çok kullanılan ekran — başvurular/ilanlar gibi
  // asıl iş akışı orada yaşıyor — bu yüzden listenin başında, profil/üyelik/
  // mesaj gibi daha az sık kullanılan öğelerden önce gösteriliyor.
  const accountLinks: { href: string; label: string }[] = user
    ? [
        ...(dashboardHref ? [{ href: dashboardHref, label: t("nav.dashboard") }] : []),
        { href: "/account", label: t("nav.accountPanel") },
        ...(user.role === "COMPANY" || user.role === "SUPPLIER" || user.role === "SUBCONTRACTOR"
          ? [{ href: "/membership", label: t("nav.membership") }]
          : []),
        ...(user.role === "CANDIDATE" || user.role === "COMPANY" || user.role === "SUBCONTRACTOR"
          ? [{ href: "/messages", label: t("nav.messages") }]
          : []),
        { href: "/favorites", label: t("nav.favorites") },
      ]
    : [];

  const guestLinks = (
    <>
      <Link
        href="/login"
        onClick={() => setMenuOpen(false)}
        className="whitespace-nowrap rounded-md bg-gold-500 px-3 py-1.5 text-center font-medium text-ink-950 hover:bg-gold-400"
      >
        {t("nav.login")}
      </Link>
      <Link
        href="/register"
        onClick={() => setMenuOpen(false)}
        className="whitespace-nowrap rounded-md bg-gold-500 px-3 py-1.5 text-center font-medium text-ink-950 hover:bg-gold-400"
      >
        {t("nav.register")}
      </Link>
    </>
  );

  // Mobil menüde hesap linkleri düz liste olarak, masaüstünde ise tek bir
  // "Hesabım" açılır menüsünde toplanıyor — çok fazla ayrı öge yatayda sığmıyordu.
  const mobileAccountLinks = user ? (
    <>
      {accountLinks.map((l) => (
        <Link key={l.href} href={l.href} className={linkClass} onClick={() => setMenuOpen(false)}>
          {l.label}
        </Link>
      ))}
      <button
        onClick={() => {
          setMenuOpen(false);
          logout();
        }}
        className="text-start text-silver-500 hover:text-gold-400"
      >
        {t("nav.logout")}
      </button>
    </>
  ) : (
    guestLinks
  );

  return (
    <header className="sticky top-0 z-[1100] border-b border-ink-800 bg-ink-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/" className="transition hover:opacity-90" onClick={() => setMenuOpen(false)}>
          <Image
            src="/logo.png"
            alt="İmece Burada"
            width={259}
            height={72}
            className="h-10 w-auto rounded-md shadow-[0_2px_10px_rgba(0,0,0,0.35)] ring-1 ring-black/10 sm:h-11"
            priority
          />
        </Link>

        <nav className="hidden items-center gap-7 text-sm xl:flex">
          {showAttendance && (
            <Link href="/puantaj" className={attendanceLinkClass} onClick={() => setMenuOpen(false)}>
              <Icon name="fact_check" className="text-base" />
              {t("nav.attendance")}
            </Link>
          )}
          <Link href="/listings" className={linkClass} onClick={() => setMenuOpen(false)}>
            {t("nav.listings")}
          </Link>

          <Link href="/wage-index" className={linkClass} onClick={() => setMenuOpen(false)}>
            {t("nav.wageIndex")}
          </Link>
          <Link href="/material-index" className={linkClass} onClick={() => setMenuOpen(false)}>
            {t("nav.materialIndex")}
          </Link>
          <Link href="/site-radar" className={linkClass} onClick={() => setMenuOpen(false)}>
            {t("nav.siteRadar")}
          </Link>

          {isLoading ? null : user ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="flex items-center gap-1.5 whitespace-nowrap text-silver-300 hover:text-gold-400"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M4.5 20c1.5-4 4.5-6 7.5-6s6 2 7.5 6" strokeLinecap="round" />
                </svg>
                {t("nav.account")}
                <span className="text-xs text-silver-500">▾</span>
              </button>

              {accountOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-52 rounded-md border border-ink-700 bg-ink-900 py-1 shadow-lg">
                  {accountLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setAccountOpen(false)}
                      className="block px-3 py-2 text-start text-sm text-silver-300 hover:bg-ink-800 hover:text-gold-400"
                    >
                      {l.label}
                    </Link>
                  ))}
                  <div className="my-1 border-t border-ink-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                    className="block w-full px-3 py-2 text-start text-sm text-silver-500 hover:bg-ink-800 hover:text-gold-400"
                  >
                    {t("nav.logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            guestLinks
          )}

          <LanguageSwitcher />
        </nav>

        <div className="flex items-center gap-2 xl:hidden" ref={mobileToggleRef}>
          <LanguageSwitcher />
          <button
            type="button"
            aria-label={menuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-md text-silver-300 hover:bg-ink-800 hover:text-gold-400"
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          ref={mobileMenuRef}
          className="flex flex-col gap-1 border-t border-ink-800 px-4 pb-4 pt-2 text-base [&>a]:block [&>a]:rounded-md [&>a]:px-3 [&>a]:py-2.5 [&>a]:hover:bg-ink-800 [&>button]:px-3 [&>button]:py-2.5 xl:hidden"
        >
          {primaryLinks}
          {mobileAccountLinks}
        </nav>
      )}
    </header>
  );
}
