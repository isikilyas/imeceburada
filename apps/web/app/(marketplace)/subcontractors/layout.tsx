import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Taşeron Firma Bul — İnşaat Taşeronları Dizini | İmece Pazaryeri",
  description: "Faturalı iş yapan taşeron firmaları meslek ve bölgeye göre bul, doğrudan iletişime geç.",
};

export default function SubcontractorsLayout({ children }: { children: ReactNode }) {
  return children;
}
