import { locale, t } from "@/i18n";

import type { Plant } from "./queries";

export const PLACEMENTS = [
  { value: "pot" as const, label: t("placement_pot") },
  { value: "ground" as const, label: t("placement_ground") },
];
export const SUNS = [
  { value: "full" as const, label: t("sun_full") },
  { value: "partial" as const, label: t("sun_partial") },
  { value: "shade" as const, label: t("sun_shade") },
];

/** 7.5 -> "7,5" in Catalan and Spanish, and "7.5" in English. */
export function formatNumber(value: number) {
  return locale === "en" ? String(value) : String(value).replace(".", ",");
}

export function plantPlace({ placement, potLitres, sun, rainExposed }: Plant) {
  const where =
    placement === "pot" && potLitres
      ? t("potWithLitres", { litres: formatNumber(potLitres) })
      : t(`placement_${placement}`);
  return [where, t(`sun_${sun}`), t(rainExposed ? "rainExposed" : "notRainExposed")].join(" · ");
}
