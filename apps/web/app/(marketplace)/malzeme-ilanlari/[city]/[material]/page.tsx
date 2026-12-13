import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MATERIAL_TYPES, MaterialListingDto } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { slugifyTurkish } from "@/lib/slug";
import { MaterialListingCard } from "@/components/material-listing-card";
import { MAJOR_CITIES, resolveCity, resolveFlatOption, siblingFlatOptions } from "@/lib/landing-helpers";

async function getListings(city: string, materialType: string) {
  try {
    return await apiFetch<{ items: MaterialListingDto[]; total: number }>(
      `/material-listings?city=${encodeURIComponent(city)}&materialType=${encodeURIComponent(materialType)}&pageSize=50`,
    );
  } catch {
    return { items: [], total: 0 };
  }
}

export async function generateMetadata({
  params,
}: {
  params: { city: string; material: string };
}): Promise<Metadata> {
  const city = resolveCity(params.city);
  const material = resolveFlatOption(MATERIAL_TYPES, params.material);
  if (!city || !material) return { title: "Sayfa Bulunamadı — İmece Pazaryeri" };

  const { total } = await getListings(city, material.value);
  const title = `${material.label} Fiyatları — ${city} | İmece Pazaryeri`;
  const description =
    total > 0
      ? `${city}'de ${total} tedarikçiden ${material.label} ilanı. Fiyatları karşılaştır, doğrudan iletişime geç.`
      : `${city}'de ${material.label} tedarikçileri için İmece Pazaryeri'ni takip et — yeni ilanlar sürekli ekleniyor.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
    ...(total === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function MaterialCityLandingPage({ params }: { params: { city: string; material: string } }) {
  const city = resolveCity(params.city);
  const material = resolveFlatOption(MATERIAL_TYPES, params.material);
  if (!city || !material) notFound();

  const { items, total } = await getListings(city, material.value);
  const siblings = siblingFlatOptions(MATERIAL_TYPES, material.value);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-2 text-xs text-silver-500">
        <Link href="/material-listings" className="hover:text-gold-400">
          Tüm Malzeme İlanları
        </Link>{" "}
        / {city}
      </p>
      <h1 className="text-2xl font-semibold text-silver-200 sm:text-3xl">
        {city} {material.label} Fiyatları ve Tedarikçileri
      </h1>
      <p className="mt-3 text-silver-500">
        {total > 0
          ? `${city}'de şu an ${total} açık ${material.label} ilanı var. Tedarikçilerle doğrudan iletişime geç, fiyat teklifi al.`
          : `${city}'de şu anda açık bir ${material.label} ilanı bulunmuyor. Aşağıdan tüm ilanlara göz atabilir ya da benzer malzemeleri inceleyebilirsin.`}
      </p>

      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((listing) => (
            <MaterialListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-6 border-t border-ink-800 pt-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-silver-300">{material.label} — Diğer Şehirler</p>
          <div className="flex flex-wrap gap-2">
            {MAJOR_CITIES.filter((c) => c !== city).map((c) => (
              <Link
                key={c}
                href={`/malzeme-ilanlari/${slugifyTurkish(c)}/${slugifyTurkish(material.value)}`}
                className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
        {siblings.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-silver-300">{city} — Benzer Malzemeler</p>
            <div className="flex flex-wrap gap-2">
              {siblings.map((m) => (
                <Link
                  key={m.value}
                  href={`/malzeme-ilanlari/${slugifyTurkish(city)}/${slugifyTurkish(m.value)}`}
                  className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
                >
                  {m.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Link
        href={`/material-listings?materialType=${encodeURIComponent(material.value)}&city=${encodeURIComponent(city)}`}
        className="mt-8 inline-block text-sm text-gold-400 hover:underline"
      >
        Filtrelerle tüm ilanlara git →
      </Link>
    </div>
  );
}
