import { DISTRICTS_BY_PROVINCE, TURKISH_PROVINCES, stringSimilarity } from "@imeceburada/shared";

const MATCH_THRESHOLD = 0.6;

function bestMatch(candidate: string, options: readonly string[]): string | null {
  if (!candidate) return null;
  let best: { option: string; score: number } | null = null;
  for (const option of options) {
    const score = stringSimilarity(candidate, option);
    if (!best || score > best.score) best = { option, score };
  }
  return best && best.score >= MATCH_THRESHOLD ? best.option : null;
}

/**
 * Tarayıcı konumunu (varsa) il/ilçeye çevirir — BigDataCloud'un ücretsiz/API-keysiz
 * reverse-geocode servisini kullanır (bkz. wage-summary-widget.tsx'teki aynı desen).
 * İzin verilmezse/alınamazsa null döner, çağıran taraf formu manuel bırakır.
 */
export function detectCurrentLocation(): Promise<{ lat: number; lng: number; province: string | null; district: string | null } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=tr`;
        fetch(url)
          .then((res) => res.json())
          .then((data) => {
            const province = bestMatch(data.principalSubdivision ?? "", TURKISH_PROVINCES);
            const district = province
              ? bestMatch(data.locality ?? data.city ?? "", DISTRICTS_BY_PROVINCE[province] ?? [])
              : null;
            resolve({ lat: latitude, lng: longitude, province, district });
          })
          .catch(() => resolve({ lat: latitude, lng: longitude, province: null, district: null }));
      },
      () => resolve(null),
      { timeout: 5000 },
    );
  });
}
