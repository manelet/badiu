import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { locale, t } from "@/i18n";
import { useColors } from "@/theme";

import { formatNumber } from "./labels";
import { formatMonths, seasonMonths } from "./months";
import type { Species } from "./queries";

type Props = { species: Species; latitude: number };

function height(centimetres: number) {
  return centimetres >= 100 ? `${formatNumber(Math.round(centimetres / 10) / 10)} m` : `${centimetres} cm`;
}

export function SpeciesSheet({ species: { profile, scientificName }, latitude }: Props) {
  const colors = useColors();
  const text = profile.texts[locale];
  const pets = { true: "petsToxic", false: "petsNotToxic", null: "petsUnknown" } as const;
  const season = (months: number[]) => (months.length ? formatMonths(seasonMonths(months, latitude)) : "");

  const facts = [
    [t("water"), t(`water_${profile.waterNeed}`) + (profile.droughtTolerant ? `, ${t("droughtTolerant")}` : "")],
    [t("light"), t(`sun_${profile.sunNeed}`)],
    [t("temperature"), t("temperatureRange", { min: profile.minTempC, max: profile.maxTempC })],
    [t("height"), t("heightUpTo", { height: height(profile.maxHeightCm) })],
    [t("lifecycle"), t(`lifecycle_${profile.lifecycle}`) + (profile.evergreen ? `, ${t("evergreen")}` : "")],
    [t("pets"), t(pets[`${profile.toxicToPets}`])],
    [t("sowing"), season(profile.sowingMonths)],
    [t("flowering"), season(profile.floweringMonths)],
    [t("harvest"), season(profile.harvestMonths)],
    [t("soil"), text.soil],
  ];

  return (
    <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.name, { color: colors.text }]}>{text.commonName}</Text>
      <Text style={[styles.scientific, { color: colors.muted }]}>
        <Text style={styles.italic}>{scientificName}</Text> · {profile.family}
      </Text>
      <Paragraph>{text.description}</Paragraph>
      {facts.map(([label, value]) =>
        value ? (
          <View key={label} style={styles.fact}>
            <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
            <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
          </View>
        ) : null,
      )}
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {t("care")}
      </Text>
      <Paragraph>{text.careNotes}</Paragraph>
      <Text style={[styles.source, { color: colors.muted }]}>{t("sheetSource")}</Text>
    </View>
  );
}

function Paragraph({ children }: { children: ReactNode }) {
  return <Text style={[styles.paragraph, { color: useColors().text }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  sheet: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  name: { fontSize: 20, fontWeight: "600" },
  scientific: { fontSize: 15 },
  italic: { fontStyle: "italic" },
  paragraph: { fontSize: 16, lineHeight: 23 },
  fact: { flexDirection: "row", gap: 12 },
  label: { fontSize: 15, width: 100 },
  value: { fontSize: 15, flex: 1 },
  heading: { fontSize: 17, fontWeight: "600", marginTop: 6 },
  source: { fontSize: 13, marginTop: 6 },
});
