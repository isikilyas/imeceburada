import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EQUIPMENT_TYPES, EquipmentListingDto } from "@imeceburada/shared";
import { apiFetch } from "@/lib/api-client";
import { slugifyTurkish } from "@/lib/slug";
import { EquipmentCard } from "@/components/equipment-card";
import { MAJOR_CITIES, resolveCity, resolveFlatOption, siblingFlatOptions } from "@/lib/landing-helpers";

async function getListings(city: string, equipmentType: string) {
  try {
    return await apiFetch<{ items: EquipmentListingDto[]; total: number }>(
      `/equipment?city=${encodeURIComponent(city)}&equipmentType=${encodeURIComponent(equipmentType)}&pageSize=50`,
    );
  } catch {
    return { items: [], total: 0 };
  }
}

export async function generateMetadata({
  params,
}: {
  params: { city: string; equipment: string };
}): Promise<Metadata> {
  const city = resolveCity(params.city);
  const equipment = resolveFlatOption(EQUIPMENT_TYPES, params.equipment);
  if (!city || !equipment) return { title: "Sayfa Bulunamadı — İmece Pazaryeri" };

  const { total } = await getListings(city, equipment.value);
  const title = `${equipment.label} Kiralama ve Satış — ${city} | İmece Pazaryeri`;
  const description =
    total > 0
      ? `${city}'de ${total} ${equipment.label} ilanı. Kiralık ve satılık makineleri karşılaştır, doğrudan iletişime geç.`
      : `${city}'de ${equipment.label} ilanları için İmece Pazaryeri'ni takip et — yeni ilanlar sürekli ekleniyor.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
    ...(total === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function EquipmentCityLandingPage({ params }: { params: { city: string; equipment: string } }) {
  const city = resolveCity(params.city);
  const equipment = resolveFlatOption(EQUIPMENT_TYPES, params.equipment);
  if (!city || !equipment) notFound();

  const { items, total } = await getListings(city, equipment.value);
  const siblings = siblingFlatOptions(EQUIPMENT_TYPES, equipment.value);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-2 text-xs text-silver-500">
        <Link href="/equipment" className="hover:text-gold-400">
          Tüm Ekipman İlanları
        </Link>{" "}
        / {city}
      </p>
      <h1 className="text-2xl font-semibold text-silver-200 sm:text-3xl">
        {city} {equipment.label} Kiralama ve Satış İlanları
      </h1>
      <p className="mt-3 text-silver-500">
        {total > 0
          ? `${city}'de şu an ${total} açık ${equipment.label} ilanı var. Sahipleriyle doğrudan iletişime geç.`
          : `${city}'de şu anda açık bir ${equipment.label} ilanı bulunmuyor. Aşağıdan tüm ilanlara göz atabilir ya da benzer ekipmanları inceleyebilirsin.`}
      </p>

      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((listing) => (
            <EquipmentCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-6 border-t border-ink-800 pt-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-silver-300">{equipment.label} — Diğer Şehirler</p>
          <div className="flex flex-wrap gap-2">
            {MAJOR_CITIES.filter((c) => c !== city).map((c) => (
              <Link
                key={c}
                href={`/ekipman-kiralama/${slugifyTurkish(c)}/${slugifyTurkish(equipment.value)}`}
                className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
        {siblings.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-silver-300">{city} — Benzer Ekipmanlar</p>
            <div className="flex flex-wrap gap-2">
              {siblings.map((e) => (
                <Link
                  key={e.value}
                  href={`/ekipman-kiralama/${slugifyTurkish(city)}/${slugifyTurkish(e.value)}`}
                  className="rounded-full border border-ink-700 px-3 py-1 text-xs text-silver-400 hover:border-gold-500 hover:text-gold-400"
                >
                  {e.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Link
        href={`/equipment?equipmentType=${encodeURIComponent(equipment.value)}&city=${encodeURIComponent(city)}`}
        className="mt-8 inline-block text-sm text-gold-400 hover:underline"
      >
        Filtrelerle tüm ilanlara git →
      </Link>
    </div>
  );
}
