import { ReactNode } from "react";

/**
 * Firma'nın iş ilanı kartı ve Tedarikçi'nin malzeme ilanı kartı görsel
 * olarak aynı kabuğu (başlık/meta satırı + sağda aksiyon alanı) paylaşır,
 * sadece veri kaynağı ve aksiyonlar farklılaşır — bu yüzden kabuk burada
 * ortaklaştırıldı, aksiyonlar ve ek içerik (ör. Tedarikçi'nin fotoğraf
 * yükleyicisi) çağıran tarafından slot olarak geçilir.
 */
export function MyListingCard({
  title,
  metaLine,
  tagLine,
  actions,
  children,
}: {
  title: string;
  metaLine: string;
  tagLine?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-ink-800 bg-ink-900 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-silver-200">{title}</p>
          <p className="text-xs text-silver-500">{metaLine}</p>
          {tagLine && <p className="mt-1 text-xs text-gold-400">{tagLine}</p>}
        </div>
        {actions && <div className="flex gap-2 text-sm">{actions}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
