import { locale, t } from "@/i18n";

import type { Plant } from "./queries";

/** 7.5 -> "7,5": Catalan and Spanish use a decimal comma. */
export function formatNumber(value: number) {
  return String(value).replace(".", ",");
}

export function plantSubtitle(plant: Plant) {
  const species = plant.expand?.species;
  return species ? `${species.profile.texts[locale].commonName} · ${species.scientificName}` : plant.scientificName;
}

export function plantPlace({ placement, potLitres, sun, rainExposed }: Plant) {
  const where =
    placement === "pot" && potLitres
      ? t("potWithLitres", { litres: formatNumber(potLitres) })
      : t(`placement_${placement}`);
  return [where, t(`sun_${sun}`), t(rainExposed ? "rainExposed" : "notRainExposed")].join(" · ");
}
