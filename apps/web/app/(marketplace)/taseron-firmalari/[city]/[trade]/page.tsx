import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ACCOUNT_CATEGORIES, SubcontractorDirectoryEntryDto } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { slugifyTurkish } from "@/lib/slug";
import { MAJOR_CITIES, resolveCity, resolveTrade, siblingProfessions } from "@/lib/landing-helpers";

async function getSubcontractors(city: string, tradeCategory: string) {
  try {
    return await apiFetch<{ items: SubcontractorDirectoryEntryDto[]; total: number }>(
      `/subcontractors?city=${encodeURIComponent(city)}&tradeCategory=${encodeURIComponent(tradeCategory)}&pageSize=50`,
    );
  } catch {
    return { items: [], total: 0 };
  }
}

export async function generateMetadata({
  params,
}: {
  params: { city: string; trade: string };
}): Promise<Metadata> {
  const city = resolveCity(params.city);
  const trade = resolveTrade(params.trade);
  if (!city || !trade) return { title: "Sayfa Bulunamadı — İmece Pazaryeri" };

  const { total } = await getSubcontractors(city, trade.value);
  const title = `${trade.label} Taşeron Firmaları — ${city} | İmece Pazaryeri`;
  const description =
    total > 0
      ? `${city}'de ${total} ${trade.label} taşeron firması. Profillerini incele, doğrudan iletişime geç.`
      : `${city}'de ${trade.label} taşeron firmaları için İmece Pazaryeri'ni takip et — yeni kayıtlar sürekli ekleniyor.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
    ...(total === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function SubcontractorTradeCityLandingPage({
  params,
}: {
  params: { city: string; trade: string };
}) {
  const city = resolveCity(params.city);
  const trade = resolveTrade(params.trade);
  if (!city || !trade) notFound();

  const { items, total } = await getSubcontractors(city, trade.value);
  const siblings = siblingProfessions(trade.value);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-2 text-xs text-silver-500">
        <Link href="/subcontractors" className="hover:text-gold-400">
          Tüm Taşeron Firmaları
        </Link>{" "}
        / {trade.branchLabel} / {city}
      </p>
      <h1 className="text-2xl font-semibold text-silver-200 sm:text-3xl">
        {city} {trade.label} Taşeron Firmaları
      </h1>
      <p className="mt-3 text-silver-500">
        {total > 0
          ? `${city}'de ${total} ${trade.label} taşeron firması kayıtlı. Profillerini incele, iş birliği için doğrudan iletişime geç.`
          : `${city}'de şu anda kayıtlı ${trade.label} taşeron firması bulunmuyor. Aşağıdan tüm taşeron firmalarına göz atabilir ya da benzer meslekleri inceleyebilirsin.`}
      </p>

      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((s) => (
            <Link
              key={s.id}
              href={`/subcontractors/${s.id}`}
              className="block rounded-lg border border-ink-800 bg-ink-900 p-4 transition hover:border-gold-500"
            >
              <p className="font-medium text-silver-200">{s.companyName}</p>
              <p className="text-sm text-silver-500">
                {s.city}
                {s.district ? ` / ${s.district}` : ""}
              </p>
              <p className="mt-1 text-[11px] text-silver-500">
                {ACCOUNT_CATEGORIES.find((a) => a.value === s.accountCategory)?.icon}{" "}
                {ACCOUNT_CATEGORIES.find((a) => a.value === s.accountCategory)?.label}
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-6 border-t border-ink-800 pt-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-silver-300">{trade.label} — Diğer Şehirler</p>
          <div className="flex flex-wrap gap-2">
            {MAJOR_CITIES.filter((c) => c !== city).map((c) => (
              <Link
                key={c}
                href={`/taseron-firmalari/${slugifyTurkish(c)}/${slugifyTurkish(trade.value)}`}
                className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
        {siblings.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-silver-300">{city} — Benzer Meslekler</p>
            <div className="flex flex-wrap gap-2">
              {siblings.map((p) => (
                <Link
                  key={p.value}
                  href={`/taseron-firmalari/${slugifyTurkish(city)}/${slugifyTurkish(p.value)}`}
                  className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
                >
                  {p.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Link
        href={`/subcontractors?tradeCategory=${encodeURIComponent(trade.value)}&city=${encodeURIComponent(city)}`}
        className="mt-8 inline-block text-sm text-gold-400 hover:underline"
      >
        Filtrelerle tüm taşeron firmalarına git →
      </Link>
    </div>
  );
}
