"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/lib/i18n/locale-context";

export function SearchBox({
  className = "",
  placeholder,
  size = "sm",
  onSubmit,
}: {
  className?: string;
  placeholder?: string;
  size?: "sm" | "lg";
  onSubmit?: () => void;
}) {
  const { t } = useLocale();
  const [q, setQ] = useState("");
  const router = useRouter();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    onSubmit?.();
  }

  const isLg = size === "lg";

  return (
    <form onSubmit={handleSubmit} className={`relative ${className}`}>
      <svg
        viewBox="0 0 24 24"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-silver-500 ${
          isLg ? "start-4 h-5 w-5" : "start-2.5 h-4 w-4"
        }`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder ?? t("formComponents.searchBox.placeholder")}
        className={`w-full rounded-md border border-ink-700 bg-ink-900 text-silver-200 placeholder:text-silver-500 focus:border-gold-500 focus:outline-none ${
          isLg ? "py-3 ps-11 pe-4 text-base shadow-[0_0_24px_-8px_rgba(212,175,55,0.2)]" : "py-1.5 ps-8 pe-3 text-sm"
        }`}
      />
    </form>
  );
}
