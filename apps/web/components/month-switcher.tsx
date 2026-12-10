"use client";

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string, locale: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
}

/** "YYYY-MM" biçiminde, içinde bulunulan ayı döner — Puantaj sayfalarının varsayılan ay değeri. */
export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function MonthSwitcher({
  month,
  onChange,
  locale,
  prevAriaLabel,
  nextAriaLabel,
}: {
  month: string;
  onChange: (month: string) => void;
  locale: string;
  prevAriaLabel: string;
  nextAriaLabel: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={prevAriaLabel}
        onClick={() => onChange(shiftMonth(month, -1))}
        className="rounded-md p-1.5 text-silver-400 hover:bg-ink-800 hover:text-gold-400"
      >
        ‹
      </button>
      <span className="min-w-[9rem] text-center text-sm font-medium capitalize text-silver-200">
        {formatMonthLabel(month, locale)}
      </span>
      <button
        type="button"
        aria-label={nextAriaLabel}
        onClick={() => onChange(shiftMonth(month, 1))}
        className="rounded-md p-1.5 text-silver-400 hover:bg-ink-800 hover:text-gold-400"
      >
        ›
      </button>
    </div>
  );
}
