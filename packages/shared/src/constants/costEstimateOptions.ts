import { HousingType } from "../types/cost-estimate";

export const HOUSING_TYPE_OPTIONS: { value: HousingType; label: string }[] = [
  { value: "RESIDENTIAL", label: "Konut" },
  { value: "VILLA", label: "Müstakil Villa" },
  { value: "COMMERCIAL", label: "Ticari" },
];
