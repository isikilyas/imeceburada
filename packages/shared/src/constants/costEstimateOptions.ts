import { HousingType, ParkingType } from "../types/cost-estimate";

export const HOUSING_TYPE_OPTIONS: { value: HousingType; label: string }[] = [
  { value: "STUDIO", label: "Stüdyo (1+0)" },
  { value: "ONE_PLUS_ONE", label: "1+1" },
  { value: "TWO_PLUS_ONE", label: "2+1" },
  { value: "THREE_PLUS_ONE", label: "3+1" },
  { value: "FOUR_PLUS_ONE", label: "4+1" },
  { value: "VILLA", label: "Villa / Müstakil" },
];

export const PARKING_TYPE_OPTIONS: { value: ParkingType; label: string }[] = [
  { value: "NONE", label: "Otopark Yok" },
  { value: "OPEN", label: "Açık Otopark" },
  { value: "CLOSED", label: "Kapalı Otopark" },
];
