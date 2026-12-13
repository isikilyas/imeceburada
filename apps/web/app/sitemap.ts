import type { MetadataRoute } from "next";
import { slugifyTurkish } from "@/lib/slug";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

const STATIC_ROUTES = [
  "",
  "/jobs",
  "/equipment",
  "/material-listings",
  "/candidates",
  "/subcontractors",
  "/site-radar",
  "/wage-index",
  "/material-index",
  "/membership",
  "/login",
  "/register",
  "/forgot-password",
];

// API'ler pageSize'ı 50 ile sınırlıyor (bkz. ilgili SearchXDto'lar) — daha
// yüksek bir değer istemek 400 döndürüp sitemap'i sessizce boş bırakırdı.
const MAX_API_PAGE_SIZE = 50;

async function fetchIds(path: string): Promise<string[]> {
  try {
    const res = await fetch(`${API_URL}${path}?pageSize=${MAX_API_PAGE_SIZE}`, { next: { revalidate: 3600 } });
    if (!res.ok) {
      console.error(`sitemap: ${path} returned ${res.status} — dynamic URLs for this section will be missing`);
      return [];
    }
    const data = (await res.json()) as { items?: { id: string }[] };
    return (data.items ?? []).map((item) => item.id);
  } catch (err) {
    console.error(`sitemap: failed to fetch ${path} — dynamic URLs for this section will be missing`, err);
    return [];
  }
}

/**
 * Şehir+meslek/kategori iniş sayfaları için — sadece şu an gerçekten açık
 * ilanı/kaydı olan kombinasyonlar sitemap'e girer (boş/ince sayfa
 * indekslenmesin diye generateMetadata'daki noindex kuralıyla tutarlı).
 */
async function fetchLandingPagePairs(
  path: string,
  cityField: string,
  categoryField: string,
): Promise<{ city: string; category: string }[]> {
  try {
    const res = await fetch(`${API_URL}${path}?pageSize=${MAX_API_PAGE_SIZE}`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: Record<string, unknown>[] };
    const seen = new Set<string>();
    const pairs: { city: string; category: string }[] = [];
    for (const item of data.items ?? []) {
      const city = item[cityField] as string | undefined;
      const category = item[categoryField] as string | undefined;
      if (!city || !category) continue;
      const key = `${city}::${category}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push({ city: slugifyTurkish(city), category: slugifyTurkish(category) });
    }
    return pairs;
  } catch {
    return [];
  }
}

/** Taşeron ilanları birden fazla meslek içerebilir (tradeCategories dizisi) — her biri ayrı çift olarak eklenir. */
async function fetchSubcontractorLandingPagePairs(): Promise<{ city: string; category: string }[]> {
  try {
    const res = await fetch(`${API_URL}/subcontractors?pageSize=${MAX_API_PAGE_SIZE}`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: { city: string; tradeCategories: string[] }[] };
    const seen = new Set<string>();
    const pairs: { city: string; category: string }[] = [];
    for (const item of data.items ?? []) {
      for (const trade of item.tradeCategories ?? []) {
        const key = `${item.city}::${trade}`;
        if (seen.has(key)) continue;
        seen.add(key);
        pairs.push({ city: slugifyTurkish(item.city), category: slugifyTurkish(trade) });
      }
    }
    return pairs;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [
    jobIds,
    equipmentIds,
    materialListingIds,
    siteRequestIds,
    jobLandingPairs,
    materialLandingPairs,
    equipmentLandingPairs,
    subcontractorLandingPairs,
    candidateLandingPairs,
  ] = await Promise.all([
    fetchIds("/jobs"),
    fetchIds("/equipment"),
    fetchIds("/material-listings"),
    fetchIds("/site-requests"),
    fetchLandingPagePairs("/jobs", "city", "tradeCategory"),
    fetchLandingPagePairs("/material-listings", "city", "materialType"),
    fetchLandingPagePairs("/equipment", "city", "equipmentType"),
    fetchSubcontractorLandingPagePairs(),
    fetchLandingPagePairs("/candidates", "city", "primaryTradeCategory"),
  ]);

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.7,
  }));

  const dynamicEntries: MetadataRoute.Sitemap = [
    ...jobIds.map((id) => ({ url: `${SITE_URL}/jobs/${id}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...equipmentIds.map((id) => ({
      url: `${SITE_URL}/equipment/${id}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...materialListingIds.map((id) => ({
      url: `${SITE_URL}/material-listings/${id}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...siteRequestIds.map((id) => ({
      url: `${SITE_URL}/site-radar/${id}`,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
    ...jobLandingPairs.map(({ city, category }) => ({
      url: `${SITE_URL}/is-ilanlari/${city}/${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...materialLandingPairs.map(({ city, category }) => ({
      url: `${SITE_URL}/malzeme-ilanlari/${city}/${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...equipmentLandingPairs.map(({ city, category }) => ({
      url: `${SITE_URL}/ekipman-kiralama/${city}/${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...subcontractorLandingPairs.map(({ city, category }) => ({
      url: `${SITE_URL}/taseron-firmalari/${city}/${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...candidateLandingPairs.map(({ city, category }) => ({
      url: `${SITE_URL}/is-arayanlar/${city}/${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];

  return [...staticEntries, ...dynamicEntries];
}
