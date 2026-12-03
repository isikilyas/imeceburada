import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "İnşaat İşçilik Ücret Endeksi — Güncel Yevmiye ve Maaşlar | İmece Pazaryeri",
  description:
    "Şehir ve meslek bazında güncel inşaat işçiliği ücret/yevmiye verilerini gör, piyasanın neresinde olduğunu öğren.",
};

export default function WageIndexLayout({ children }: { children: ReactNode }) {
  return children;
}
