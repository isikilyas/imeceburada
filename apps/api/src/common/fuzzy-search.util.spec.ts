import { rankByFuzzyMatch } from "./fuzzy-search.util";

interface Listing {
  id: string;
  text: string;
}

const listings: Listing[] = [
  { id: "1", text: "İnşaat sahasında vinç operatörü aranıyor" },
  { id: "2", text: "Elektrikçi ustası acil iş arıyor" },
  { id: "3", text: "Kalıpçı ekibi İstanbul'da görevlendirilecek" },
];

describe("rankByFuzzyMatch", () => {
  it("finds a listing despite a typo in the query", () => {
    const result = rankByFuzzyMatch("inşaaat", listings, (l) => l.text, 10);
    expect(result.map((l) => l.id)).toContain("1");
  });

  it("ranks the closest match first for a multi-word typo'd query", () => {
    const result = rankByFuzzyMatch("elektirikci", listings, (l) => l.text, 10);
    expect(result[0]?.id).toBe("2");
  });

  it("returns an empty list when nothing is close enough", () => {
    const result = rankByFuzzyMatch("zzxxqq", listings, (l) => l.text, 10);
    expect(result).toHaveLength(0);
  });

  it("returns an empty list for an empty query", () => {
    expect(rankByFuzzyMatch("   ", listings, (l) => l.text, 10)).toHaveLength(0);
  });

  it("respects the limit", () => {
    const result = rankByFuzzyMatch("ekibi", listings, (l) => l.text, 1);
    expect(result).toHaveLength(1);
  });
});
