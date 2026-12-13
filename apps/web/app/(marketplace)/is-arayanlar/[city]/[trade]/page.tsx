import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ACCOUNT_CATEGORIES, CandidateDirectoryEntryDto } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { slugifyTurkish } from "@/lib/slug";
import { Avatar } from "@/components/avatar";
import { MAJOR_CITIES, resolveCity, resolveTrade, siblingProfessions } from "@/lib/landing-helpers";

async function getCandidates(city: string, tradeCategory: string) {
  try {
    return await apiFetch<{ items: CandidateDirectoryEntryDto[]; total: number }>(
      `/candidates?city=${encodeURIComponent(city)}&tradeCategory=${encodeURIComponent(tradeCategory)}&pageSize=50`,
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

  const { total } = await getCandidates(city, trade.value);
  const title = `${city} ${trade.label} İş Arıyor — İmece Pazaryeri`;
  const description =
    total > 0
      ? `${city}'de iş arayan ${total} ${trade.label}. Profillerini incele, doğrudan iletişime geç.`
      : `${city}'de iş arayan ${trade.label} profilleri için İmece Pazaryeri'ni takip et — yeni kayıtlar sürekli ekleniyor.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
    ...(total === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CandidateTradeCityLandingPage({
  params,
}: {
  params: { city: string; trade: string };
}) {
  const city = resolveCity(params.city);
  const trade = resolveTrade(params.trade);
  if (!city || !trade) notFound();

  const { items, total } = await getCandidates(city, trade.value);
  const siblings = siblingProfessions(trade.value);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-2 text-xs text-silver-500">
        <Link href="/candidates" className="hover:text-gold-400">
          Tüm İş Arayanlar
        </Link>{" "}
        / {trade.branchLabel} / {city}
      </p>
      <h1 className="text-2xl font-semibold text-silver-200 sm:text-3xl">
        {city} {trade.label} İş Arayanlar
      </h1>
      <p className="mt-3 text-silver-500">
        {total > 0
          ? `${city}'de iş arayan ${total} ${trade.label} kayıtlı. Profillerini incele, doğrudan iletişime geç.`
          : `${city}'de şu anda iş arayan ${trade.label} kaydı bulunmuyor. Aşağıdan tüm iş arayanlara göz atabilir ya da benzer meslekleri inceleyebilirsin.`}
      </p>

      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((c) => (
            <Link
              key={c.id}
              href={`/candidates/${c.id}`}
              className="block rounded-lg border border-ink-800 bg-ink-900 p-4 transition hover:border-gold-500"
            >
              <div className="flex items-center gap-3">
                <Avatar photoUrl={c.photoUrl} size={40} />
                <p className="font-medium text-silver-200">{c.fullName}</p>
              </div>
              <p className="mt-1 text-sm text-silver-500">
                {c.city}
                {c.district ? ` / ${c.district}` : ""} · {c.experienceYears} yıl deneyim
              </p>
              <p className="mt-1 text-[11px] text-silver-500">
                {ACCOUNT_CATEGORIES.find((a) => a.value === c.accountCategory)?.icon}{" "}
                {ACCOUNT_CATEGORIES.find((a) => a.value === c.accountCategory)?.label}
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
                href={`/is-arayanlar/${slugifyTurkish(c)}/${slugifyTurkish(trade.value)}`}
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
                  href={`/is-arayanlar/${slugifyTurkish(city)}/${slugifyTurkish(p.value)}`}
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
        href={`/candidates?tradeCategory=${encodeURIComponent(trade.value)}&city=${encodeURIComponent(city)}`}
        className="mt-8 inline-block text-sm text-gold-400 hover:underline"
      >
        Filtrelerle tüm iş arayanlara git →
      </Link>
    </div>
  );
}
