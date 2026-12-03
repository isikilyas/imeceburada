import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Şantiye Radarı — Acil Usta, Ekipman ve Malzeme Talepleri | İmece Pazaryeri",
  description: "Şantiyeler için anlık usta, ekipman, malzeme ve taşeron talebi ilanlarını harita üzerinde gör.",
};

export default function SiteRadarLayout({ children }: { children: ReactNode }) {
  return children;
}
