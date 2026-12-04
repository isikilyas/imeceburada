"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/locale-context";

interface ShareButtonProps {
  text: string;
  className?: string;
}

/**
 * Instagram'ın WhatsApp/Facebook gibi önceden doldurulmuş bir paylaşım linki yok —
 * bu yüzden metni/linki panoya kopyalayıp instagram.com'u açıyoruz, kullanıcı
 * hikaye/DM'ye kendi yapıştırıyor.
 */
export function ShareButton({ text, className }: ShareButtonProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function copyToClipboard(value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function shareTo(platform: "whatsapp" | "facebook" | "instagram" | "copy") {
    const url = window.location.href;
    const message = `${text} ${url}`;

    if (platform === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      setOpen(false);
    } else if (platform === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
        "_blank",
        "noopener,noreferrer",
      );
      setOpen(false);
    } else if (platform === "instagram") {
      copyToClipboard(message);
      window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    } else {
      copyToClipboard(message);
    }
  }

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          className ??
          "inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-silver-300 transition hover:border-green-500 hover:text-green-400"
        }
      >
        <span>📤</span> {t("components.shareButton.share")}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-md border border-ink-700 bg-ink-900 py-1 shadow-xl">
          <button
            type="button"
            onClick={() => shareTo("whatsapp")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-silver-300 hover:bg-ink-800 hover:text-green-400"
          >
            💬 {t("components.shareButton.whatsapp")}
          </button>
          <button
            type="button"
            onClick={() => shareTo("facebook")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-silver-300 hover:bg-ink-800 hover:text-blue-400"
          >
            📘 {t("components.shareButton.facebook")}
          </button>
          <button
            type="button"
            onClick={() => shareTo("instagram")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-silver-300 hover:bg-ink-800 hover:text-pink-400"
          >
            📷 {t("components.shareButton.instagram")}
          </button>
          <button
            type="button"
            onClick={() => shareTo("copy")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-silver-300 hover:bg-ink-800 hover:text-gold-400"
          >
            🔗 {copied ? t("components.shareButton.copied") : t("components.shareButton.copyLink")}
          </button>
        </div>
      )}
    </div>
  );
}
