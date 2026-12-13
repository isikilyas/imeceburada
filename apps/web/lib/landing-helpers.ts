import { TRADE_FIELDS, TURKISH_PROVINCES, TradeProfession } from "@imeceburada/shared";
import { slugifyTurkish } from "@/lib/slug";

/** İnşaat hizmeti arayanların en çok aradığı büyük şehirler — SEO iniş sayfalarında çapraz bağlantı için. */
export const MAJOR_CITIES = [
  "İstanbul",
  "Ankara",
  "İzmir",
  "Bursa",
  "Antalya",
  "Adana",
  "Konya",
  "Gaziantep",
  "Kocaeli",
  "Mersin",
];

export function resolveCity(slug: string): string | null {
  return TURKISH_PROVINCES.find((p) => slugifyTurkish(p) === slug) ?? null;
}

export function resolveTrade(slug: string): { value: string; label: string; branchLabel: string } | null {
  for (const field of TRADE_FIELDS) {
    for (const branch of field.branches) {
      const found = branch.professions.find((p) => slugifyTurkish(p.value) === slug);
      if (found) return { value: found.value, label: found.label, branchLabel: branch.label };
    }
  }
  return null;
}

/** Aynı branştaki, mevcut meslek dışında birkaç meslek daha — "ilgili aramalar" çapraz linki için. */
export function siblingProfessions(tradeValue: string, limit = 5): TradeProfession[] {
  for (const field of TRADE_FIELDS) {
    for (const branch of field.branches) {
      if (branch.professions.some((p) => p.value === tradeValue)) {
        return branch.professions.filter((p) => p.value !== tradeValue).slice(0, limit);
      }
    }
  }
  return [];
}

export function resolveFlatOption<T extends { value: string; label: string }>(list: T[], slug: string): T | null {
  return list.find((item) => slugifyTurkish(item.value) === slug) ?? null;
}

/** Aynı listeden mevcut seçenek dışında birkaç tane daha — "ilgili aramalar" çapraz linki için. */
export function siblingFlatOptions<T extends { value: string; label: string }>(
  list: T[],
  currentValue: string,
  limit = 6,
): T[] {
  return list.filter((item) => item.value !== currentValue).slice(0, limit);
}
