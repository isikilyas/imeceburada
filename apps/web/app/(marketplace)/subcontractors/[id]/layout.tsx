import type { Metadata } from "next";
import type { ReactNode } from "react";

// GET /subcontractors/:id COMPANY rolü gerektirir — Google'ın crawler'ı
// burada hiçbir zaman gerçek içerik göremeyecek, indekslemeye değer yok.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SubcontractorDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
