import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "İnşaat Malzemesi Fiyat Endeksi — Güncel Piyasa Fiyatları | İmece Pazaryeri",
  description: "Çimento, demir ve diğer inşaat malzemelerinin güncel piyasa fiyatlarını şehre göre karşılaştır.",
};

export default function MaterialIndexLayout({ children }: { children: ReactNode }) {
  return children;
}
