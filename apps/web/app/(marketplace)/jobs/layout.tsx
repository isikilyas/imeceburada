import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "İnşaat İş İlanları — Usta, Mühendis ve Teknisyen Pozisyonları | İmece Pazaryeri",
  description:
    "İnşaat sektöründe güncel iş ilanlarını incele: usta, mühendis, teknisyen ve daha fazlası. Şehrine ve mesleğine göre filtrele, hemen başvur.",
};

export default function JobsLayout({ children }: { children: ReactNode }) {
  return children;
}
