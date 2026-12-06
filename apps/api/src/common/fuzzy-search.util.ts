import { stringSimilarity } from "@imeceburada/shared";

/** Havuzu makul boyutta tutmak için — normal arama sonuç bulamadığında bu kadar kaydı tarar. */
export const FUZZY_SEARCH_POOL_SIZE = 300;

/** Bu benzerliğin altındaki kelime eşleşmeleri "yakın" sayılmaz — bkz. stringSimilarity (0-1 ölçek). */
const FUZZY_SEARCH_SIMILARITY_THRESHOLD = 0.5;

/**
 * Normal "contains" araması hiç sonuç bulamadığında devreye girer: kullanıcının
 * yazım hatası yapmış olabileceğini varsayıp sorgudaki her kelimeyi kaydın
 * metnindeki en yakın kelimeyle (bigram benzerliğiyle) karşılaştırır, ortalama
 * benzerliğe göre sıralar. Normal arama sonuç bulduğunda hiç çağrılmaz —
 * davranışı değiştirmez, sadece "sonuç yok" durumunu "en yakın sonuçlar"a çevirir.
 */
export function rankByFuzzyMatch<T>(
  query: string,
  candidates: T[],
  getSearchableText: (item: T) => string,
  limit: number,
): T[] {
  const queryWords = query.trim().split(/\s+/).filter((w) => w.length >= 2);
  if (queryWords.length === 0) return [];

  const scored = candidates
    .map((item) => {
      const textWords = getSearchableText(item).trim().split(/\s+/).filter((w) => w.length >= 2);
      if (textWords.length === 0) return { item, score: 0 };
      const score =
        queryWords.reduce((sum, qWord) => {
          const best = textWords.reduce((max, tWord) => Math.max(max, stringSimilarity(qWord, tWord)), 0);
          return sum + best;
        }, 0) / queryWords.length;
      return { item, score };
    })
    .filter((s) => s.score >= FUZZY_SEARCH_SIMILARITY_THRESHOLD);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
