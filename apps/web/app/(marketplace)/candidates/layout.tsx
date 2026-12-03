import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Usta ve Personel Bul — İnşaat Sektörü Aday Dizini | İmece Pazaryeri",
  description:
    "İnşaat sektöründe iş arayan usta, mühendis ve teknik personeli meslek ve şehre göre bul, doğrudan iletişime geç.",
};

export default function CandidatesLayout({ children }: { children: ReactNode }) {
  return children;
}
