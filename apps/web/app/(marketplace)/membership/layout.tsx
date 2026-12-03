import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Üyelik Planları — Firma, Tedarikçi ve Taşeron Hesapları | İmece Pazaryeri",
  description: "Firma, tedarikçi ve taşeron hesapları için üyelik planlarını ve avantajlarını incele.",
};

export default function MembershipLayout({ children }: { children: ReactNode }) {
  return children;
}
