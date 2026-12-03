import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "İnşaat Malzemesi İlanları ve Fiyatları | İmece Pazaryeri",
  description:
    "Çimento, demir, tuğla ve daha fazla inşaat malzemesi ilanını incele, tedarikçilerle doğrudan iletişime geç.",
};

export default function MaterialListingsLayout({ children }: { children: ReactNode }) {
  return children;
}
