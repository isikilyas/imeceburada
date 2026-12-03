import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "İş Makinesi ve Ekipman Kiralama İlanları | İmece Pazaryeri",
  description:
    "Kiralık veya satılık iş makinesi, ekipman ve şantiye araçları — şehrine göre ara, doğrudan sahibiyle iletişime geç.",
};

export default function EquipmentLayout({ children }: { children: ReactNode }) {
  return children;
}
