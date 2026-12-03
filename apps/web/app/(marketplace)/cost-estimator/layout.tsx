import type { Metadata } from "next";
import type { ReactNode } from "react";

// Sadece COMPANY rolüne açık, giriş gerektiren bir araç — indekslemeye değer yok.
export const metadata: Metadata = {
  title: "Yapı Maliyeti Hesapla | İmece Pazaryeri",
  robots: { index: false, follow: false },
};

export default function CostEstimatorLayout({ children }: { children: ReactNode }) {
  return children;
}
