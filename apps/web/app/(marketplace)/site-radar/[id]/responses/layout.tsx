import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Gelen Yanıtlar | İmece Pazaryeri",
  robots: { index: false, follow: false },
};

export default function SiteRequestResponsesLayout({ children }: { children: ReactNode }) {
  return children;
}
